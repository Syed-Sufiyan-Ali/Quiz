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
  MailCheck,
  RefreshCw,
  UserPlus,
  Mail,
  ExternalLink,
  Copy,
  KeyRound,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  QuizSubmissionRecord,
  subscribeSubmissions,
  deleteSubmissionRecord,
  signInAdminWithGoogle,
  signInAdminWithGoogleRedirect,
  signInAdminWithEmail,
  registerAdminWithEmail,
  sendAdminPasswordReset,
  sendAdminVerificationEmail,
  reloadAdminUser,
  signOutAdmin,
} from '../firebase';
import { SupraDriftLoader } from './SupraDriftLoader';
import { fetchFirewallTicket } from '../utils/firewall';

interface AdminPanelViewProps {
  currentUser: User | null;
  authReady: boolean;
  initialAuthError?: unknown;
  onUserVerifiedRefresh: () => void;
  onBackToLobby: () => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  currentUser,
  authReady,
  initialAuthError,
  onUserVerifiedRefresh,
  onBackToLobby,
}) => {
  const [emailInput, setEmailInput] = useState(ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string>('');
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [offerRegistration, setOfferRegistration] = useState(false);
  const [offerReset, setOfferReset] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [submissions, setSubmissions] = useState<QuizSubmissionRecord[]>([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [lectureFilter, setLectureFilter] = useState<string>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [certSendingId, setCertSendingId] = useState<string | null>(null);
  const [certNotice, setCertNotice] = useState<string | null>(null);

  const isMatchingAdminEmail =
    Boolean(currentUser) && currentUser?.email?.toLowerCase() === ADMIN_EMAIL;
  const isVerifiedAdmin =
    isMatchingAdminEmail && currentUser?.emailVerified === true;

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

  const extractAuthCode = (err: unknown): string => {
    if (typeof err === 'object' && err !== null && 'code' in err) {
      return String((err as { code: unknown }).code ?? '');
    }
    return '';
  };

  const formatAuthError = (err: unknown): string => {
    const code = extractAuthCode(err);
    const msg = err instanceof Error ? err.message : String(err);

    if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Domain "${host}" is not authorized in Firebase Authentication. Add "${host}" under Firebase Console -> Authentication -> Settings -> Authorized domains. [${code || 'auth/unauthorized-domain'}]`;
    }
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      msg.includes('popup-blocked') ||
      msg.includes('popup-closed-by-user')
    ) {
      return `Google sign-in popup could not complete inside this frame (${code || 'popup closed'}). Open Quizera in a new browser tab below or use Email & Password sign-in.`;
    }
    if (code === 'auth/internal-error' || code === 'auth/network-request-failed') {
      return `Browser blocked cross-origin popup communication or network request (${code}). Try opening Quizera in a new tab below or sign in with Email & Password.`;
    }
    if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
      return `This sign-in provider is disabled in Firebase Console -> Authentication -> Sign-in method. Enable Google and/or Email/Password there first. [${code}]`;
    }
    if (
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password'
    ) {
      return `Incorrect password or this admin account does not exist yet in Firebase Authentication -> Users. You can create the account below, send a password reset email, or sign in with Google. [${code}]`;
    }
    if (code === 'auth/email-already-in-use') {
      return `An account for ${ADMIN_EMAIL} already exists. Enter its password above, send a password reset email below, or sign in with Google. [${code}]`;
    }
    if (code === 'auth/too-many-requests') {
      return `Too many sign-in or verification attempts. Wait a minute and try again, or use Google Sign-In. [${code}]`;
    }
    return code ? `${msg} [${code}]` : msg;
  };

  useEffect(() => {
    if (!initialAuthError) return;
    setAuthErrorCode(extractAuthCode(initialAuthError));
    setAuthError(formatAuthError(initialAuthError));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAuthError]);

  // Auto-check email verification when user returns to this tab after clicking inbox link
  useEffect(() => {
    if (!isMatchingAdminEmail || currentUser?.emailVerified) return;
    const handleFocus = async () => {
      if (!currentUser) return;
      try {
        await reloadAdminUser(currentUser);
        onUserVerifiedRefresh();
      } catch {
        // Ignore transient focus reload errors
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [isMatchingAdminEmail, currentUser, onUserVerifiedRefresh]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthErrorCode('');
    setAuthInfo(null);
    setOfferRegistration(false);
    setOfferReset(false);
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
      setAuthErrorCode(extractAuthCode(err));
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleRedirectLogin = async () => {
    setAuthError(null);
    setAuthErrorCode('');
    setAuthBusy(true);
    try {
      await signInAdminWithGoogleRedirect();
    } catch (err) {
      setAuthErrorCode(extractAuthCode(err));
      setAuthError(formatAuthError(err));
      setAuthBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthErrorCode('');
    setAuthInfo(null);
    setOfferRegistration(false);
    setOfferReset(false);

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
        setAuthInfo(
          'Signed in! Your Email/Password account still needs one-time email verification before Firestore unlocks scores. Click "Send Verification Email" below.'
        );
      }
    } catch (err) {
      const code = extractAuthCode(err);
      setAuthErrorCode(code);
      if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
        setOfferRegistration(true);
        setOfferReset(true);
      } else if (code === 'auth/wrong-password' || code === 'auth/email-already-in-use') {
        setOfferReset(true);
      }
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateAdminAccount = async () => {
    setAuthError(null);
    setAuthErrorCode('');
    setAuthInfo(null);
    if (emailInput.trim().toLowerCase() !== ADMIN_EMAIL) {
      setAuthError(`Only ${ADMIN_EMAIL} can be registered.`);
      return;
    }
    if (passwordInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    try {
      await registerAdminWithEmail(emailInput, passwordInput);
      setOfferRegistration(false);
      setOfferReset(false);
      setAuthInfo(
        `Admin account created and verification email sent to ${ADMIN_EMAIL}. Open the verification link in your inbox, then return here (or click "I Verified — Refresh Status").`
      );
    } catch (err) {
      const code = extractAuthCode(err);
      setAuthErrorCode(code);
      if (code === 'auth/email-already-in-use') {
        setOfferRegistration(false);
        setOfferReset(true);
      }
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError(null);
    setAuthInfo(null);
    setAuthBusy(true);
    try {
      await sendAdminPasswordReset(ADMIN_EMAIL);
      setAuthInfo(
        `Password reset email sent to ${ADMIN_EMAIL}. Check your inbox (and spam folder) to set your password, then sign in again.`
      );
    } catch (err) {
      setAuthErrorCode(extractAuthCode(err));
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendVerification = async () => {
    if (!currentUser) return;
    setAuthError(null);
    setAuthErrorCode('');
    setAuthInfo(null);
    setAuthBusy(true);
    try {
      await sendAdminVerificationEmail(currentUser);
      setAuthInfo(
        `Verification link sent to ${currentUser.email}. Check your inbox (and spam folder), click the link, then press "I Verified — Refresh Status".`
      );
    } catch (err) {
      setAuthErrorCode(extractAuthCode(err));
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!currentUser) return;
    setAuthError(null);
    setAuthErrorCode('');
    setAuthBusy(true);
    try {
      const refreshed = await reloadAdminUser(currentUser);
      onUserVerifiedRefresh();
      if (!refreshed?.emailVerified) {
        setAuthError(
          'Email is still marked unverified. Make sure you clicked the link in your email inbox, then try again—or sign in directly with Google.'
        );
      }
    } catch (err) {
      setAuthErrorCode(extractAuthCode(err));
      setAuthError(formatAuthError(err));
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
        row.rollNo.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q);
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
      'Email',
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
      let s = String(val);
      // Prevent CSV/Excel formula injection (cells beginning with =, +, -, @, tab, or CR)
      if (/^[=+\-@\t\r]/.test(s)) {
        s = `'${s}`;
      }
      if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const rows = filteredSubmissions.map((r) => [
      r.studentName,
      r.rollNo,
      r.email,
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
    a.download = `quizera-scores-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendRowCertificate = async (row: QuizSubmissionRecord) => {
    if (!row.email) {
      setCertNotice(`No email recorded for ${row.studentName}.`);
      return;
    }
    setCertSendingId(row.id);
    setCertNotice(null);
    try {
      const ticket = await fetchFirewallTicket('certificate-send');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (ticket) {
        headers['X-Quizera-Firewall'] = ticket;
      }
      const res = await fetch('/api/certificate/send', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          studentName: row.studentName,
          rollNo: row.rollNo,
          email: row.email,
          subjectTitle:
            row.lectureFilter === 'ALL'
              ? 'Quizera Assessment'
              : row.lectureFilter,
          accuracy: row.accuracy,
          score: row.score,
          correctCount: row.correctCount,
          totalQuestions: row.totalQuestions,
          certificateId: `QZ-${row.id.slice(-8).toUpperCase()}`,
        }),
      });
      const rawText = await res.text();
      let data: { error?: string; message?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          rawText.slice(0, 180) || `Server returned status ${res.status}.`
        );
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to send certificate email.');
      }
      setCertNotice(data.message || `Processed certificate for ${row.email}.`);
    } catch (err) {
      setCertNotice(
        err instanceof Error ? err.message : 'Unable to send certificate email.'
      );
    } finally {
      setCertSendingId(null);
    }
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
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <SupraDriftLoader
          variant="compact"
          title="Checking Admin Session..."
          subtitle="Verifying instructor credentials"
        />
      </main>
    );
  }

  if (!isVerifiedAdmin) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="supra-trd-stripe h-1.5 w-full" aria-hidden="true" />
          <div className="bg-carbon-950 text-white px-6 sm:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-racing-500" />
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                Admin Panel Sign In
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackToLobby}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>
          <div className="p-6 sm:p-8 space-y-6">

          <p className="text-sm text-slate-600 leading-relaxed">
            Restricted to instructor account{' '}
            <span className="font-mono font-semibold text-slate-900">
              {ADMIN_EMAIL}
            </span>
            . Sign in to view student scores, roll numbers, and export reports.
          </p>

          {/* Signed in with matching admin email, but email is not verified yet */}
          {isMatchingAdminEmail && !currentUser?.emailVerified && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start gap-2.5 text-sm text-amber-950">
                <MailCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Verify {currentUser?.email} to Unlock Scoreboard
                  </p>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Your password worked, and Firebase requires your email to be
                    verified before granting Firestore Admin read access. Send the
                    verification link below, click it in your inbox, then refresh.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleSendVerification}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  <MailCheck className="w-3.5 h-3.5" />
                  <span>Send Verification Email</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleCheckVerification}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>I Verified — Refresh Status</span>
                </button>
                <button
                  type="button"
                  onClick={() => signOutAdmin()}
                  className="text-xs font-semibold text-amber-900 underline ml-auto cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}

          {/* Signed in with a different email */}
          {currentUser && !isMatchingAdminEmail && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950 flex items-start justify-between gap-3">
              <span>
                Currently signed in as{' '}
                <strong>{currentUser.email ?? 'Unknown'}</strong>, which does not
                have admin access.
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

          {authInfo && (
            <div className="bg-racing-50 border border-racing-200 rounded-xl p-4 text-sm text-racing-950">
              {authInfo}
            </div>
          )}

          {authError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>

              {authErrorCode === 'auth/unauthorized-domain' && typeof window !== 'undefined' && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(window.location.hostname);
                      setCopiedDomain(true);
                      setTimeout(() => setCopiedDomain(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-900 bg-white border border-red-300 rounded-lg hover:bg-red-100 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedDomain ? 'Copied!' : `Copy "${window.location.hostname}"`}</span>
                  </button>
                  <a
                    href="https://console.firebase.google.com/project/endless-beacon-7hl8x/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Firebase Authorized Domains</span>
                  </a>
                </div>
              )}

              {(authErrorCode === 'auth/popup-blocked' ||
                authErrorCode === 'auth/popup-closed-by-user' ||
                authErrorCode === 'auth/cancelled-popup-request' ||
                authErrorCode === 'auth/internal-error') &&
                typeof window !== 'undefined' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={`${window.location.origin}/?view=admin`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-racing-600 rounded-lg hover:bg-racing-700"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Admin Login in New Tab</span>
                    </a>
                    {window.self === window.top && (
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={handleGoogleRedirectLogin}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <span>Try Redirect Sign-In</span>
                      </button>
                    )}
                  </div>
                )}

              {(offerRegistration || offerReset) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {offerRegistration && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleCreateAdminAccount}
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        Create Admin Account ({ADMIN_EMAIL}) with Entered Password
                      </span>
                    </button>
                  )}
                  {offerReset && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handlePasswordReset}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-900 bg-white border border-red-300 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Send Password Reset Email</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {authBusy && (
            <SupraDriftLoader
              variant="compact"
              title="Authenticating Admin..."
              subtitle="Connecting to Firebase Authentication"
            />
          )}

          {/* Primary Google Sign-In */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-racing-600 rounded-xl hover:bg-racing-700 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {authBusy ? 'Signing in...' : `Sign in with Google (${ADMIN_EMAIL})`}
              </span>
            </button>
            {typeof window !== 'undefined' && window.self !== window.top && (
              <p className="text-[11px] text-slate-500 text-center">
                Inside an embedded preview?{' '}
                <a
                  href={`${window.location.origin}/?view=admin`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-racing-600 font-semibold hover:underline"
                >
                  Open Admin Login in a new tab
                </a>{' '}
                if browser popup messaging is restricted.
              </p>
            )}
          </div>

          {!(isMatchingAdminEmail && !currentUser?.emailVerified) && (
            <>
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
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handlePasswordReset}
                      className="text-xs font-medium text-racing-600 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-500"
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
            </>
          )}
          </div>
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
            Quizera Instructor Dashboard · Signed in as {currentUser?.email}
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
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-racing-600 rounded-lg hover:bg-racing-700 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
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
          <span className="font-mono text-2xl font-bold text-racing-600 tabular-nums mt-1 block">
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

      {certNotice && (
        <div className="bg-racing-50 border border-racing-200 rounded-xl p-4 text-sm text-racing-950 flex items-center justify-between gap-3">
          <span>{certNotice}</span>
          <button
            type="button"
            onClick={() => setCertNotice(null)}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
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
            placeholder="Filter by student name, roll no, or email..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-racing-500"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          {[
            'ALL',
            ...Array.from(
              new Set(
                submissions
                  .map((s) => s.lectureFilter)
                  .filter((d) => Boolean(d) && d !== 'ALL')
              )
            ).slice(0, 4),
          ].map((deck) => (
            <button
              key={deck}
              type="button"
              onClick={() => setLectureFilter(deck)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                lectureFilter === deck
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {deck === 'ALL' ? 'All Decks' : deck}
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
                <th className="px-5 py-3.5">Email</th>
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
                  <td colSpan={9} className="px-5 py-6">
                    <SupraDriftLoader
                      variant="compact"
                      title="Loading Student Score Records..."
                      subtitle="Syncing Quizera scoreboard entries"
                    />
                  </td>
                </tr>
              ) : filteredSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-slate-500">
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
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {row.email || '—'}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-racing-700 tabular-nums">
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
                      <div className="inline-flex items-center gap-2">
                        {row.email && (
                          <button
                            type="button"
                            disabled={certSendingId === row.id}
                            onClick={() => void handleSendRowCertificate(row)}
                            title={`Email certificate to ${row.email}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-racing-700 bg-racing-50 border border-racing-200 rounded-lg hover:bg-racing-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>
                              {certSendingId === row.id ? 'Sending...' : 'Cert'}
                            </span>
                          </button>
                        )}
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
                      </div>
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
