# Security Specification: Quizera

## 1. Data Invariants
1. **Submissions Collection (`/submissions/{submissionId}`)**:
   - Every submission must include `studentName` (2–60 chars), `rollNo` (2–32 chars matching `^[a-zA-Z0-9_\-\/\. ]+$`), `email` (5–120 chars valid email format), bounded integer metrics (`score`, `correctCount`, `totalQuestions`, `accuracy`, `bestStreak`, `elapsedSeconds`), allowlisted `lectureFilter` and `categoryFilter` strings, and server-verified `submittedAt == request.time`.
   - Submissions are **create-only** for quiz takers and **immutable** (`allow update: if false;`) so scores cannot be tampered with after submission.
   - Because `studentName`, `rollNo`, and `email` identify individual students (PII), **all reads (`get`, `list`) and deletes (`delete`) are strictly restricted to the verified Admin** (`syedsufiyanali2007890@gmail.com` with `email_verified == true`).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated List Scrape**: Non-admin executes `list` on `/submissions` -> `PERMISSION_DENIED`.
2. **Unauthenticated Single Get**: Non-admin executes `get` on `/submissions/sub1` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: User with `email == 'syedsufiyanali2007890@gmail.com'` and `email_verified == false` executes `list` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: Create payload includes extra key `isAdminOverride: true` -> `PERMISSION_DENIED` (`hasOnly` check).
5. **Score Manipulation / Tampering**: Student attempts `update` on existing submission to raise `score` -> `PERMISSION_DENIED` (`allow update: if false`).
6. **Out-of-Bounds Score**: Create payload sets `score: 9999999` -> `PERMISSION_DENIED`.
7. **Out-of-Bounds Accuracy**: Create payload sets `accuracy: 150` -> `PERMISSION_DENIED`.
8. **Client-Spoofed Timestamp**: Create payload sets `submittedAt` to a past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
9. **Oversized Student Name (DoW)**: Create payload passes 500-char `studentName` -> `PERMISSION_DENIED`.
10. **Invalid Roll No / Email Format**: Create payload passes `<script>alert(1)</script>` in `rollNo` or malformed `email` -> `PERMISSION_DENIED` (regex guard).
11. **Oversized Document ID Poisoning**: Create payload uses 200-char `submissionId` -> `PERMISSION_DENIED` (`isValidId` guard).
12. **Unauthorized Delete**: Non-admin attempts `delete` on `/submissions/sub1` -> `PERMISSION_DENIED`.
