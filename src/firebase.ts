import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  reload,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { QuizQuestion } from './data/quizQuestions';

export const ADMIN_EMAIL = 'syedsufiyanali2007890@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({
  login_hint: ADMIN_EMAIL,
  prompt: 'select_account',
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const safeError = rawMessage.toLowerCase().includes('permission')
    ? 'Missing or insufficient permissions.'
    : 'Database request failed.';
  console.error(`Firestore ${operationType} failed at ${path ?? 'unknown'}: ${safeError}`);
  throw new Error(safeError);
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface QuizSubmissionInput {
  studentName: string;
  rollNo: string;
  email: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  accuracy: number;
  bestStreak: number;
  elapsedSeconds: number;
  lectureFilter: string;
  categoryFilter: 'ALL' | 'Conceptual' | 'Critical Thinking' | 'Theory' | 'Scenario-Based';
}

export interface QuizSubmissionRecord extends QuizSubmissionInput {
  id: string;
  submittedAt: Date | null;
}

export async function submitQuizScore(
  input: QuizSubmissionInput
): Promise<string> {
  const cleanName = input.studentName
    .replace(/[\x00-\x1f\x7f]+/g, ' ')
    .trim()
    .slice(0, 60);
  const cleanRoll = input.rollNo
    .replace(/[\x00-\x1f\x7f]+/g, ' ')
    .trim()
    .replace(/[^a-zA-Z0-9_\-/. ]/g, '')
    .slice(0, 32);
  const cleanEmail = input.email
    .replace(/[\x00-\x1f\x7f]+/g, '')
    .trim()
    .toLowerCase()
    .slice(0, 120);

  if (cleanName.length < 2 || cleanRoll.length < 2) {
    throw new Error('Student Name and Roll No must each be at least 2 characters.');
  }
  if (cleanEmail.length < 5 || !EMAIL_PATTERN.test(cleanEmail)) {
    throw new Error('Please provide a valid email address.');
  }

  const totalQuestions = Math.max(1, Math.min(50, Math.round(input.totalQuestions)));
  const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(input.correctCount)));
  const score = Math.max(0, Math.min(correctCount * 300, Math.round(input.score)));
  const accuracy = Math.max(
    0,
    Math.min(100, Math.round((correctCount / totalQuestions) * 100))
  );
  const bestStreak = Math.max(0, Math.min(correctCount, Math.round(input.bestStreak)));
  const elapsedSeconds = Math.max(0, Math.min(86400, Math.round(input.elapsedSeconds)));
  const cleanLecture =
    (input.lectureFilter || 'ALL')
      .replace(/[\x00-\x1f\x7f]+/g, ' ')
      .trim()
      .slice(0, 80) || 'ALL';

  const submissionId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `submissions/${submissionId}`;

  try {
    await setDoc(doc(db, 'submissions', submissionId), {
      studentName: cleanName,
      rollNo: cleanRoll,
      email: cleanEmail,
      score,
      correctCount,
      totalQuestions,
      accuracy,
      bestStreak,
      elapsedSeconds,
      lectureFilter: cleanLecture,
      categoryFilter: input.categoryFilter,
      submittedAt: serverTimestamp(),
    });
    return submissionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeSubmissions(
  onData: (records: QuizSubmissionRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'submissions';
  const q = query(collection(db, path), orderBy('submittedAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: QuizSubmissionRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const ts = data.submittedAt as Timestamp | undefined;
        return {
          id: docSnap.id,
          studentName: String(data.studentName ?? ''),
          rollNo: String(data.rollNo ?? ''),
          email: String(data.email ?? ''),
          score: Number(data.score ?? 0),
          correctCount: Number(data.correctCount ?? 0),
          totalQuestions: Number(data.totalQuestions ?? 0),
          accuracy: Number(data.accuracy ?? 0),
          bestStreak: Number(data.bestStreak ?? 0),
          elapsedSeconds: Number(data.elapsedSeconds ?? 0),
          lectureFilter: data.lectureFilter ?? 'ALL',
          categoryFilter: data.categoryFilter ?? 'ALL',
          submittedAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function deleteSubmissionRecord(id: string): Promise<void> {
  const path = `submissions/${id}`;
  try {
    await deleteDoc(doc(db, 'submissions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function signInAdminWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInAdminWithGoogleRedirect() {
  return signInWithRedirect(auth, googleProvider);
}

export async function consumeAdminRedirectResult() {
  return getRedirectResult(auth);
}

export async function signInAdminWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerAdminWithEmail(email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await sendEmailVerification(cred.user);
  return cred;
}

export async function sendAdminPasswordReset(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function sendAdminVerificationEmail(user: User) {
  return sendEmailVerification(user);
}

export async function reloadAdminUser(user: User) {
  await reload(user);
  await user.getIdToken(true);
  return auth.currentUser;
}

export async function signOutAdmin() {
  return signOut(auth);
}

export type SavedQuizTone = 'Conceptual' | 'Critical Thinking' | 'Theory';
export type SavedQuizDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface SavedQuizInput {
  title: string;
  subject: string;
  tone: SavedQuizTone;
  difficulty: SavedQuizDifficulty;
  questions: QuizQuestion[];
  creatorName: string;
}

export interface SavedQuizRecord extends SavedQuizInput {
  id: string;
  questionCount: number;
  createdAtIso: string;
  syncedToCloud: boolean;
}

const SAVED_QUIZZES_STORAGE_KEY = 'quizera_saved_quizzes_v1';
const VALID_CATEGORIES = new Set([
  'Conceptual',
  'Critical Thinking',
  'Theory',
  'Scenario-Based',
]);

function sanitizeSavedQuestionList(
  rawQuestions: unknown,
  fallbackSubject: string,
  fallbackTone: SavedQuizTone
): QuizQuestion[] {
  if (!Array.isArray(rawQuestions)) return [];
  const usedIds = new Set<number>();
  const sanitized: QuizQuestion[] = [];

  for (let i = 0; i < Math.min(50, rawQuestions.length); i++) {
    const item = rawQuestions[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawOptions = Array.isArray(obj.options) ? obj.options : [];
    if (rawOptions.length < 4) continue;

    const options: [string, string, string, string] = [
      String(rawOptions[0] ?? '').slice(0, 300),
      String(rawOptions[1] ?? '').slice(0, 300),
      String(rawOptions[2] ?? '').slice(0, 300),
      String(rawOptions[3] ?? '').slice(0, 300),
    ];
    if (options.some((opt) => opt.trim().length === 0)) continue;

    const questionText = String(obj.question ?? '').trim().slice(0, 600);
    if (questionText.length < 3) continue;

    let numericId = Math.round(Number(obj.id) || i + 1);
    if (!Number.isFinite(numericId) || numericId <= 0 || usedIds.has(numericId)) {
      numericId = 10000 + i + 1;
    }
    usedIds.add(numericId);

    const rawIdx = Number(obj.correctIndex);
    const correctIndex: 0 | 1 | 2 | 3 =
      rawIdx === 0 || rawIdx === 1 || rawIdx === 2 || rawIdx === 3 ? rawIdx : 0;

    const rawCat = String(obj.category ?? fallbackTone);
    const category = VALID_CATEGORIES.has(rawCat)
      ? (rawCat as QuizQuestion['category'])
      : fallbackTone;

    const rawSnippet =
      obj.codeSnippet && typeof obj.codeSnippet === 'object'
        ? (obj.codeSnippet as Record<string, unknown>)
        : null;
    const codeText = rawSnippet ? String(rawSnippet.code ?? '').trim().slice(0, 1200) : '';

    sanitized.push({
      id: numericId,
      lecture: String(obj.lecture ?? fallbackSubject).slice(0, 80),
      category,
      slideRef: String(obj.slideRef ?? `Question ${i + 1}`).slice(0, 80),
      question: questionText,
      options,
      correctIndex,
      hint: String(obj.hint ?? '').slice(0, 300),
      explanation: String(obj.explanation ?? '').slice(0, 500),
      ...(codeText
        ? {
            codeSnippet: {
              language:
                String(rawSnippet?.language ?? '').toLowerCase() === 'sql'
                  ? 'sql'
                  : 'java',
              code: codeText,
            },
          }
        : {}),
    });
  }

  return sanitized;
}

export function loadLocalSavedQuizzes(): SavedQuizRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_QUIZZES_STORAGE_KEY);
    if (!raw || raw.length > 512 * 1024) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validRecords: SavedQuizRecord[] = [];
    for (const item of parsed.slice(0, 40)) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (typeof obj.id !== 'string' || !/^[a-zA-Z0-9_-]{4,128}$/.test(obj.id)) {
        continue;
      }
      const title = String(obj.title ?? '').trim().slice(0, 80);
      if (title.length < 2) continue;
      const subject = String(obj.subject ?? title).trim().slice(0, 60) || 'General Study';
      const tone: SavedQuizTone =
        obj.tone === 'Critical Thinking' || obj.tone === 'Theory'
          ? obj.tone
          : 'Conceptual';
      const difficulty: SavedQuizDifficulty =
        obj.difficulty === 'Easy' || obj.difficulty === 'Hard'
          ? obj.difficulty
          : 'Medium';
      const questions = sanitizeSavedQuestionList(obj.questions, subject, tone);
      if (questions.length === 0) continue;

      validRecords.push({
        id: obj.id,
        title,
        subject,
        tone,
        difficulty,
        questions,
        questionCount: questions.length,
        creatorName: String(obj.creatorName ?? 'Quizera Student').trim().slice(0, 60) || 'Quizera Student',
        createdAtIso:
          typeof obj.createdAtIso === 'string'
            ? obj.createdAtIso.slice(0, 40)
            : new Date().toISOString(),
        syncedToCloud: Boolean(obj.syncedToCloud),
      });
    }
    return validRecords;
  } catch {
    return [];
  }
}

export function writeLocalSavedQuizzes(items: SavedQuizRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SAVED_QUIZZES_STORAGE_KEY,
      JSON.stringify(items.slice(0, 40))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertLocalSavedQuiz(record: SavedQuizRecord): SavedQuizRecord[] {
  const existing = loadLocalSavedQuizzes().filter((q) => q.id !== record.id);
  const next = [record, ...existing].slice(0, 40);
  writeLocalSavedQuizzes(next);
  return next;
}

export function removeLocalSavedQuiz(id: string): SavedQuizRecord[] {
  const next = loadLocalSavedQuizzes().filter((q) => q.id !== id);
  writeLocalSavedQuizzes(next);
  return next;
}

export async function saveCustomQuiz(
  input: SavedQuizInput
): Promise<SavedQuizRecord> {
  const cleanTitle = (input.title || input.subject || 'Custom Quiz')
    .trim()
    .slice(0, 80);
  const cleanSubject = (input.subject || cleanTitle || 'General Study')
    .trim()
    .slice(0, 60);
  const cleanCreator = (input.creatorName || 'Quizera Student')
    .trim()
    .slice(0, 60);

  const safeTitle = cleanTitle.length >= 2 ? cleanTitle : 'Custom Quiz';
  const safeSubject = cleanSubject.length >= 2 ? cleanSubject : 'General Study';
  const safeCreator = cleanCreator.length >= 2 ? cleanCreator : 'Quizera Student';

  const boundedQuestions = input.questions.slice(0, 50).map((q, idx) => ({
    id: Number(q.id) || idx + 1,
    lecture: String(q.lecture || safeSubject).slice(0, 80),
    category: q.category || input.tone,
    slideRef: String(q.slideRef || `Question ${idx + 1}`).slice(0, 80),
    question: String(q.question || '').slice(0, 600),
    options: [
      String(q.options?.[0] ?? ''),
      String(q.options?.[1] ?? ''),
      String(q.options?.[2] ?? ''),
      String(q.options?.[3] ?? ''),
    ] as [string, string, string, string],
    correctIndex: ([0, 1, 2, 3].includes(Number(q.correctIndex))
      ? Number(q.correctIndex)
      : 0) as 0 | 1 | 2 | 3,
    hint: String(q.hint || '').slice(0, 300),
    explanation: String(q.explanation || '').slice(0, 500),
    ...(q.codeSnippet
      ? {
          codeSnippet: {
            language: q.codeSnippet.language === 'sql' ? ('sql' as const) : ('java' as const),
            code: String(q.codeSnippet.code || '').slice(0, 1200),
          },
        }
      : {}),
  }));

  if (boundedQuestions.length === 0) {
    throw new Error('Cannot save a quiz with zero questions.');
  }

  const quizId = `qz_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `saved_quizzes/${quizId}`;

  const payload = {
    title: safeTitle,
    subject: safeSubject,
    tone: input.tone,
    difficulty: input.difficulty,
    questionCount: boundedQuestions.length,
    questions: boundedQuestions,
    creatorName: safeCreator,
    createdAt: serverTimestamp(),
  };

  let syncedToCloud = false;
  try {
    await setDoc(doc(db, 'saved_quizzes', quizId), payload);
    syncedToCloud = true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const record: SavedQuizRecord = {
    id: quizId,
    title: safeTitle,
    subject: safeSubject,
    tone: input.tone,
    difficulty: input.difficulty,
    questionCount: boundedQuestions.length,
    questions: boundedQuestions,
    creatorName: safeCreator,
    createdAtIso: new Date().toISOString(),
    syncedToCloud,
  };

  upsertLocalSavedQuiz(record);
  return record;
}

export async function fetchSavedQuizById(quizId: string): Promise<SavedQuizRecord | null> {
  const cleanId = quizId.trim();
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanId)) {
    throw new Error('Enter a valid Saved Quiz ID (letters, numbers, underscores, or hyphens).');
  }

  const localMatch = loadLocalSavedQuizzes().find((q) => q.id === cleanId);
  if (localMatch) return localMatch;

  const path = `saved_quizzes/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'saved_quizzes', cleanId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const ts = data.createdAt as Timestamp | undefined;
    const subject = String(data.subject ?? 'General Study').trim().slice(0, 60) || 'General Study';
    const tone: SavedQuizTone =
      data.tone === 'Critical Thinking' || data.tone === 'Theory'
        ? data.tone
        : 'Conceptual';
    const difficulty: SavedQuizDifficulty =
      data.difficulty === 'Easy' || data.difficulty === 'Hard'
        ? data.difficulty
        : 'Medium';
    const questions = sanitizeSavedQuestionList(data.questions, subject, tone);
    if (questions.length === 0) {
      throw new Error('The requested quiz contains no valid questions.');
    }
    const record: SavedQuizRecord = {
      id: snap.id,
      title: String(data.title ?? 'Saved Quiz').trim().slice(0, 80) || 'Saved Quiz',
      subject,
      tone,
      difficulty,
      questionCount: questions.length,
      questions,
      creatorName: String(data.creatorName ?? 'Quizera Student').trim().slice(0, 60) || 'Quizera Student',
      createdAtIso:
        ts && typeof ts.toDate === 'function'
          ? ts.toDate().toISOString()
          : new Date().toISOString(),
      syncedToCloud: true,
    };
    upsertLocalSavedQuiz(record);
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
