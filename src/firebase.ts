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
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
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
  const cleanName = input.studentName.trim().slice(0, 60);
  const cleanRoll = input.rollNo
    .trim()
    .replace(/[^a-zA-Z0-9_\-/. ]/g, '')
    .slice(0, 32);
  const cleanEmail = input.email.trim().toLowerCase().slice(0, 120);

  if (cleanName.length < 2 || cleanRoll.length < 2) {
    throw new Error('Student Name and Roll No must each be at least 2 characters.');
  }
  if (cleanEmail.length < 5 || !EMAIL_PATTERN.test(cleanEmail)) {
    throw new Error('Please provide a valid email address.');
  }

  const totalQuestions = Math.max(1, Math.min(50, Math.round(input.totalQuestions)));
  const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(input.correctCount)));
  const score = Math.max(0, Math.min(25000, Math.round(input.score)));
  const accuracy = Math.max(0, Math.min(100, Math.round(input.accuracy)));
  const bestStreak = Math.max(0, Math.min(50, Math.round(input.bestStreak)));
  const elapsedSeconds = Math.max(0, Math.min(86400, Math.round(input.elapsedSeconds)));
  const cleanLecture = (input.lectureFilter || 'ALL').trim().slice(0, 80) || 'ALL';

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
