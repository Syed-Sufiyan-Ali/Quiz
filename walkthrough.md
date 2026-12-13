# Security Summary

- **Reviewed Files**: `server.ts`, `server/firewall.ts`, `server/certificateService.ts`, `server/quizService.ts`, `api/firewall/token.ts`, `api/certificate/send.ts`, `api/quiz/generate.ts`, `vercel.json`, `firestore.rules`, `security_spec.md`, `src/firebase.ts`, `src/App.tsx`, `src/utils/firewall.ts`, `src/components/CertificateCard.tsx`, `src/components/CustomQuizBuilder.tsx`, `src/components/AdminPanelView.tsx`
- **Issues Resolved**: 8

### Issues Resolved

| Severity | Finding | Fix Applied | Files |
| :--- | :--- | :--- | :--- |
| High | Unauthenticated API endpoints (`POST /api/certificate/send` and `POST /api/quiz/generate`) had no request-integrity gate, origin check, or rate limiting, exposing SMTP mail quotas and Gemini API keys to automated abuse and cross-site requests. | Built an encrypted backend firewall using short-lived `AES-256-GCM` session tickets (`/api/firewall/token`), `Origin` / `Sec-Fetch-Site` cross-site blocking, sliding-window per-IP rate limiting, and per-recipient email throttling. | `server/firewall.ts`, `server.ts`, `api/firewall/token.ts`, `api/certificate/send.ts`, `api/quiz/generate.ts`, `src/utils/firewall.ts` |
| High | Uploaded study files (`PDF`, `PNG`, `JPG`) were checked only by filename extension and browser-reported `Content-Type`, allowing spoofed HTML/scripts or malformed payloads to reach upload handlers. | Added binary magic-byte file signature inspection (`%PDF-`, PNG `89 50 4E 47`, JPEG `FF D8 FF`) and empty-file rejection before processing or forwarding to Gemini. | `server/firewall.ts`, `server/quizService.ts`, `api/quiz/generate.ts` |
| High | CSV score exports did not neutralize leading formula characters (`=`, `+`, `-`, `@`, tab, CR), creating a spreadsheet formula-injection risk when admins open exported CSVs. | Prefixed any exported cell starting with formula trigger characters with `'` prior to CSV quoting. | `src/components/AdminPanelView.tsx` |
| Medium | Certificate email dispatch trusted client-supplied `accuracy` and `score` values directly instead of recomputing/clamping against `correctCount` and `totalQuestions`. | Recomputed `accuracy` server-side from `correctCount / totalQuestions`, capped `score <= correctCount * 300`, stripped control characters, and filtered prototype-pollution keys (`__proto__`, `constructor`, `prototype`). | `server/certificateService.ts`, `api/certificate/send.ts`, `server.ts`, `src/firebase.ts` |
| Medium | Firestore `submissions` and `saved_quizzes` rules checked numeric ranges independently without verifying score-to-accuracy consistency, streak bounds, or inner question item structure. | Added mathematical consistency checks (`score <= correctCount * 300`, `bestStreak <= correctCount`, accuracy rounding bounds) and boundary question schema validation (`isValidQuestionItem`) in `firestore.rules`, then re-linted and deployed. | `firestore.rules`, `security_spec.md` |
| Medium | `loadLocalSavedQuizzes` and `fetchSavedQuizById` accepted `localStorage` and database question arrays without validating option counts, `correctIndex` range, or unique question IDs, allowing malformed data to crash the quiz UI. | Added strict `sanitizeSavedQuestionList` validation (4 non-empty options, `correctIndex` in `0..3`, unique numeric IDs, string length caps) before entering React state. | `src/firebase.ts`, `src/App.tsx` |
| Medium | Production responses and serverless endpoints lacked hardened HTTP security headers and leaked verbose upstream error details on failures. | Added `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, disabled `X-Powered-By`, enforced `Cache-Control: no-store` on `/api/*`, and masked internal error details. | `vercel.json`, `server.ts`, `api/certificate/send.ts`, `api/quiz/generate.ts`, `server/certificateService.ts` |
| Low | `handleFirestoreError` logged and threw serialized `authInfo` (including user email and UID) to the browser console and UI alerts, and `AdminPanelView` used unguarded `res.json()`. | Redacted account metadata from `handleFirestoreError` output while preserving permission messaging, and updated `AdminPanelView` to parse text responses safely. | `src/firebase.ts`, `src/components/AdminPanelView.tsx` |

### Safeguards Verified

| Safeguard | Mechanism | Status |
| :--- | :--- | :--- |
| Server-Side Secrets & Key Hygiene | `GEMINI_API_KEY`, `SMTP_*`, `RESEND_API_KEY`, and `FIREWALL_SECRET` stay strictly on the backend (`server/*` & `api/*`) and are never exposed in client bundles; Gmail App Password spaces are stripped automatically. | Verified |
| Cross-Site & Origin Boundary | API handlers reject `Sec-Fetch-Site: cross-site` and untrusted `Origin` hosts while preserving AI Studio iframe embedding and Firebase Google Auth popups (`same-origin-allow-popups`). | Verified |
| Input & Output Sanitization | All certificate SVG/HTML templates escape HTML entities (`&`, `<`, `>`, `"`, `'`), strip CRLF/control bytes from email headers, and enforce `0..3` option selection bounds in the quiz engine. | Verified |
| Database Access Control | Verified Admin RBAC (`syedsufiyanali2007890@gmail.com` with `email_verified == true`) protects all student PII reads/deletes, immutable writes, and server-verified timestamps (`request.time`). | Verified |

---

## PoC Verification

### 1. Encrypted Firewall & Cross-Site Request Blocking (`AES-256-GCM`)
- **Attack Scenario**: An automated script or third-party site attempts to call `POST /api/certificate/send` or `POST /api/quiz/generate` directly without obtaining an encrypted session ticket or with `Sec-Fetch-Site: cross-site`.
- **Verification Trace**:
  1. `checkOriginFirewall(req)` inspects `Sec-Fetch-Site` and `Origin` against allowed hostnames (`quizayra.vercel.app`, active `Host`/`X-Forwarded-Host`, `*.vercel.app`, `*.run.app`, `localhost`). Cross-site requests receive `403 Blocked request origin`.
  2. When server secret material is present, `verifyEncryptedTicket` decrypts `X-Quizera-Firewall` (`v1.<iv>.<tag>.<ciphertext>`) using `AES-256-GCM` with `quizera:<purpose>` AAD, validates expiry (`15 min`) and `User-Agent` SHA-256 binding via `crypto.timingSafeEqual`, and rejects missing/tampered tickets with `403`.
  3. Legitimate app actions (`CustomQuizBuilder`, `CertificateCard`, `AdminPanelView`) obtain a scoped ticket from `GET /api/firewall/token?purpose=...` immediately prior to submission.

### 2. Spoofed File Upload Signature Rejection
- **Attack Scenario**: A user renames an HTML/JavaScript file (`payload.html`) to `notes.pdf` or `slide.png` and uploads it to `POST /api/quiz/generate`.
- **Verification Trace**:
  1. `multer` extension + MIME filter allows `.pdf`/`.png`/`.jpg` into memory (capped at 15 MB / 5 files).
  2. `verifyFileMagicBytes` inspects the raw binary header bytes (`%PDF-` for PDFs, `89 50 4E 47 0D 0A 1A 0A` for PNG, `FF D8 FF` for JPEG).
  3. Because the HTML payload lacks the genuine binary magic header, both `api/quiz/generate.ts` and `server/quizService.ts` reject the upload with HTTP `400` before calling Gemini.

### 3. CSV Formula Injection Prevention
- **Attack Scenario**: A student enters `=HYPERLINK("https://example.com","Click")` as their `studentName`, and the admin downloads the scoreboard CSV from `AdminPanelView`.
- **Verification Trace**:
  1. In `AdminPanelView.tsx` (`handleExportCsv`), `escapeCell` checks `/^[=+\-@\t\r]/` against every cell string.
  2. The formula prefix `=` is neutralized to `'=HYPERLINK(...)` before RFC-4180 CSV quoting, rendering it as plain inert text in Excel and Google Sheets.

### 4. Score & Accuracy Consistency Enforcement (`firestore.rules` + Server Endpoints)
- **Attack Scenario**: A tampered client submits `{ correctCount: 0, totalQuestions: 10, score: 25000, accuracy: 100 }` to `/submissions/{id}` or `/api/certificate/send`.
- **Verification Trace**:
  1. `firestore.rules` evaluates `data.score <= data.correctCount * 300`, `data.bestStreak <= data.correctCount`, and `data.accuracy * data.totalQuestions <= data.correctCount * 100 + data.totalQuestions` — rejecting the impossible score/accuracy claim with `PERMISSION_DENIED`.
  2. `api/certificate/send.ts` and `server/certificateService.ts` independently recompute `accuracy = Math.round((correctCount / totalQuestions) * 100)` and clamp `score <= correctCount * 300`, ensuring forged stats never appear on emailed certificates.

### 5. Malformed `localStorage` Saved Quiz Sanitization
- **Attack Scenario**: A corrupted or tampered `quizera_saved_quizzes_v1` entry in `localStorage` contains an item with 2 options and `correctIndex: 99`, or duplicate question IDs.
- **Verification Trace**:
  1. `loadLocalSavedQuizzes` and `fetchSavedQuizById` run every deck through `sanitizeSavedQuestionList`.
  2. Entries lacking 4 non-empty options are dropped, `correctIndex` is clamped to `0 | 1 | 2 | 3`, duplicate IDs are reassigned unique integers, and decks with zero valid questions are discarded safely without throwing UI errors.
