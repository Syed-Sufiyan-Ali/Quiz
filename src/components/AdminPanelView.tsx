import React, { useState, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import {
  ShieldCheck,
  LogOut,
  Download,
  Search,
  Trash2,
  ArrowLeft,
  AlertCircle,
  Lock,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  QuizSubmissionRecord,
  subscribeSubmissions,
  deleteSubmissionRecord,
  signInAdminWithGoogle,
  signInAdminWithEmail,
  signOutAdmin,
} from '../firebase';

interface AdminPanelViewProps {
  currentUser: User | null;
  authReady: boolean;
  onBackToLobby: () => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  currentUser,
  authReady,
  onBackToLobby,
}) => {
  const [emailInput, setEmailInput] = useState(ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [submissions, setSubmissions] = useState<QuizSubmissionRecord[]>([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [lectureFilter, setLectureFilter] = useState<string>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isVerifiedAdmin =
    Boolean(currentUser) &&
    currentUser?.email?.toLowerCase() === ADMIN_EMAIL &&
    currentUser?.emailVerified === true;

  useEffect(() => {
    if (!authReady || !isVerifiedAdmin) {
      setSubmissions([]);
      return;
    }

    setLoadingRows(true);
    setDataError(null);
    const unsubscribe = subscribeSubmissions(
      (records) => {
        setSubmissions(records);
        setLoadingRows(false);
      },
      (err) => {
        setDataError(
          err.message.includes('permission')
            ? 'Insufficient permissions to read quiz submissions.'
            : 'Unable to load submissions from Firestore.'
        );
        setLoadingRows(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, isVerifiedAdmin]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const cred = await signInAdminWithGoogle();
      if (cred.user.email?.toLowerCase() !== ADMIN_EMAIL) {
        await signOutAdmin();
        setAuthError(
          `Signed in as ${cred.user.email ?? 'unknown account'}. Only ${ADMIN_EMAIL} is authorized for the Admin Panel.`
        );
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in failed.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (emailInput.trim().toLowerCase() !== ADMIN_EMAIL) {
      setAuthError(`Only ${ADMIN_EMAIL} is authorized to access the Admin Panel.`);
      return;
    }
    if (!passwordInput) {
      setAuthError('Please enter your admin password.');
      return;
    }

    setAuthBusy(true);
    try {
      const cred = await signInAdminWithEmail(emailInput, passwordInput);
      if (!cred.user.emailVerified) {
        await signOutAdmin();
        setAuthError(
          'Your email/password account is not marked as verified in Firebase Authentication. Please sign in with Google above or verify your email in Firebase Console.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('operation-not-allowed') ||
        msg.includes('user-not-found') ||
        msg.includes('invalid-credential')
      ) {
        setAuthError(
          'Email/Password login is either not enabled in Firebase Console or the password is not registered for this email yet. You can sign in immediately using the "Sign in with Google" button above, or enable Email/Password in Firebase Console -> Authentication -> Sign-in method.'
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const filteredSubmissions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return submissions.filter((row) => {
      const matchLecture =
        lectureFilter === 'ALL' || row.lectureFilter === lectureFilter;
      const matchSearch =
        q === '' ||
        row.studentName.toLowerCase().includes(q) ||
        row.rollNo.toLowerCase().includes(q);
      return matchLecture && matchSearch;
    });
  }, [submissions, searchTerm, lectureFilter]);

  const stats = useMemo(() => {
    if (submissions.length === 0) {
      return { total: 0, avgScore: 0, avgAccuracy: 0, topScore: 0 };
    }
    const total = submissions.length;
    const avgScore = Math.round(
      submissions.reduce((acc, r) => acc + r.score, 0) / total
    );
    const avgAccuracy = Math.round(
      submissions.reduce((acc, r) => acc + r.accuracy, 0) / total
    );
    const topScore = Math.max(...submissions.map((r) => r.score));
    return { total, avgScore, avgAccuracy, topScore };
  }, [submissions]);

  const handleExportCsv = () => {
    const headers = [
      'Student Name',
      'Roll No',
      'Score',
      'Correct',
      'Total Questions',
      'Accuracy (%)',
      'Best Streak',
      'Duration (s)',
      'Lecture Scope',
      'Question Type',
      'Submitted At',
    ];
    const escapeCell = (val: string | number) => {
      const s = String(val);
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const rows = filteredSubmissions.map((r) => [
      r.studentName,
      r.rollNo,
      r.score,
      r.correctCount,
      r.totalQuestions,
      r.accuracy,
      r.bestStreak,
      r.elapsedSeconds,
      r.lectureFilter,
      r.categoryFilter,
      r.submittedAt ? r.submittedAt.toISOString() : '',
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCell).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `java-oop-quiz-scores-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSubmissionRecord(id);
      setConfirmDeleteId(null);
    } catch {
      setDataError('Failed to delete the selected record.');
    }
  };

  if (!authReady) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-sm text-slate-500">
        Checking admin session...
      </main>
    );
  }

  if (!isVerifiedAdmin) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-blue-600" />
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Admin Panel Sign In
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackToLobby}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Restricted to instructor account{' '}
            <span className="font-mono font-semibold text-slate-900">
              {ADMIN_EMAIL}
            </span>
            . Sign in to view student scores, roll numbers, and export reports.
          </p>

          {currentUser && !isVerifiedAdmin && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950 flex items-start justify-between gap-3">
              <span>
                Currently signed in as{' '}
                <strong>{currentUser.email ?? 'Unknown'}</strong>, which does not
                have verified admin access.
              </span>
              <button
                type="button"
                onClick={() => signOutAdmin()}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          )}

          {authError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {/* Primary Google Sign-In */}
          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {authBusy ? 'Signing in...' : `Sign in with Google (${ADMIN_EMAIL})`}
            </span>
          </button>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-500">
                Or sign in with Email &amp; Password
              </span>
            </div>
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full px-5 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 disabled:opacity-50 cursor-pointer transition-colors"
            >
              Sign in with Email &amp; Password
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Instructor Dashboard · Signed in as {currentUser?.email}
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Student Score Records
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Quiz</span>
          </button>
          <button
            type="button"
            disabled={filteredSubmissions.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            onClick={() => signOutAdmin()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Total Submissions
          </span>
          <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1 block">
            {stats.total}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Average Score
          </span>
          <span className="font-mono text-2xl font-bold text-blue-600 tabular-nums mt-1 block">
            {stats.avgScore} pts
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Average Accuracy
          </span>
          <span className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1 block">
            {stats.avgAccuracy}%
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Highest Score
          </span>
          <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1 block">
            {stats.topScore} pts
          </span>
        </div>
      </section>

      {dataError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{dataError}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by student name or roll no..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          {['ALL', 'Class 18: Java GUI', 'Class 19: JDBC & SQL'].map((lec) => (
            <button
              key={lec}
              type="button"
              onClick={() => setLectureFilter(lec)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                lectureFilter === lec
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lec === 'ALL' ? 'All Decks' : lec}
            </button>
          ))}
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3.5">Student Name</th>
                <th className="px-5 py-3.5">Roll No</th>
                <th className="px-5 py-3.5">Score</th>
                <th className="px-5 py-3.5">Correct</th>
                <th className="px-5 py-3.5">Accuracy</th>
                <th className="px-5 py-3.5">Deck</th>
                <th className="px-5 py-3.5">Submitted</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingRows ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    Loading student score records...
                  </td>
                </tr>
              ) : filteredSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    No student quiz submissions recorded yet.
                  </td>
                </tr>
              ) : (
                filteredSubmissions.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {row.studentName}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-700">
                      {row.rollNo}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-blue-700 tabular-nums">
                      {row.score}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-700 tabular-nums">
                      {row.correctCount}/{row.totalQuestions}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-emerald-700 tabular-nums">
                      {row.accuracy}%
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {row.lectureFilter === 'ALL' ? 'Full Deck' : row.lectureFilter}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                      {row.submittedAt
                        ? row.submittedAt.toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Just now'}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {confirmDeleteId === row.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDelete(row.id)}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(row.id)}
                          aria-label={`Delete submission for ${row.studentName}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
};
