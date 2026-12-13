# Security Specification: Quizera

## 1. Data Invariants
1. **Submissions Collection (`/submissions/{submissionId}`)**:
   - Every submission must include `studentName` (2–60 chars), `rollNo` (2–32 chars matching `^[a-zA-Z0-9_\-\/\. ]+$`), `email` (5–120 chars valid email format), bounded integer metrics (`score`, `correctCount`, `totalQuestions`, `accuracy`, `bestStreak`, `elapsedSeconds`) with mathematical consistency enforced (`score <= correctCount * 300`, `bestStreak <= correctCount`, and `accuracy` within rounding tolerance of `correctCount / totalQuestions`), allowlisted `lectureFilter` and `categoryFilter` strings, and server-verified `submittedAt == request.time`.
   - Submissions are **create-only** for quiz takers and **immutable** (`allow update: if false;`) so scores cannot be tampered with after submission.
   - Because `studentName`, `rollNo`, and `email` identify individual students (PII), **all reads (`get`, `list`) and deletes (`delete`) are strictly restricted to the verified Admin** (`syedsufiyanali2007890@gmail.com` with `email_verified == true`).

2. **Saved Quizzes Collection (`/saved_quizzes/{quizId}`)**:
   - Contains **no PII** (no email, phone, or roll number)—only `title` (2–80 chars), `subject` (2–60 chars), allowlisted `tone` (`Conceptual`, `Critical Thinking`, `Theory`), allowlisted `difficulty` (`Easy`, `Medium`, `Hard`), bounded integer `questionCount` (`1..50`), bounded `questions` list (`1..50` items matching `questionCount` with strict schema/type/size validation on boundary question items), `creatorName` (2–60 chars), and server-verified `createdAt == request.time`.
   - Single-document `get` is permitted by exact valid ID (`isValidId(quizId)`) so saved quizzes can be fetched and replayed by Quiz ID without exposing collection-wide `list` scraping (`allow list: if isAdmin();`).
   - Saved quizzes are immutable (`allow update: if false;`) and deletions are restricted to verified Admin (`allow delete: if isAdmin() && isValidId(quizId);`).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated List Scrape (`/submissions`)**: Non-admin executes `list` on `/submissions` -> `PERMISSION_DENIED`.
2. **Unauthenticated List Scrape (`/saved_quizzes`)**: Non-admin executes `list` on `/saved_quizzes` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: User with `email == 'syedsufiyanali2007890@gmail.com'` and `email_verified == false` executes `list` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: Create payload on `/submissions` or `/saved_quizzes` includes extra key `isAdminOverride: true` -> `PERMISSION_DENIED` (`hasOnly` check).
5. **Score / Quiz Tampering**: Client attempts `update` on existing submission or saved quiz -> `PERMISSION_DENIED` (`allow update: if false`).
6. **Out-of-Bounds Question Count / Array DoW**: SavedQuiz payload supplies 200 questions or mismatched `questionCount` -> `PERMISSION_DENIED`.
7. **Empty or Malformed Questions Array**: SavedQuiz payload passes `questions: []` or `questions: ["not-a-map"]` -> `PERMISSION_DENIED`.
8. **Client-Spoofed Timestamp**: Create payload sets `submittedAt` or `createdAt` to a past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
9. **Oversized Title / Student Name (DoW)**: Create payload passes 500-char `title` or `studentName` -> `PERMISSION_DENIED`.
10. **Invalid Tone / Difficulty / Category**: Create payload passes un-allowlisted `tone` or `difficulty` -> `PERMISSION_DENIED`.
11. **Oversized Document ID Poisoning**: Create payload uses 200-char document ID or invalid characters -> `PERMISSION_DENIED` (`isValidId` guard).
12. **Unauthorized Delete**: Non-admin attempts `delete` on `/submissions/{id}` or `/saved_quizzes/{id}` -> `PERMISSION_DENIED`.
