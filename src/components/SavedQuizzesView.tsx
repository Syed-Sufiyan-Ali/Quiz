import React, { useState } from 'react';
import {
  Play,
  Trash2,
  ArrowLeft,
  Bookmark,
  Search,
  Copy,
  Check,
  Plus,
  User,
  Hash,
  Mail,
  AlertCircle,
} from 'lucide-react';
import {
  SavedQuizRecord,
  EMAIL_PATTERN,
  fetchSavedQuizById,
} from '../firebase';
import { StudentIdentity } from './LobbyView';
import { SupraDriftLoader } from './SupraDriftLoader';

interface SavedQuizzesViewProps {
  savedQuizzes: SavedQuizRecord[];
  student: StudentIdentity;
  onChangeStudent: (next: StudentIdentity) => void;
  onLaunchSavedQuiz: (quiz: SavedQuizRecord) => void;
  onImportSavedQuiz: (quiz: SavedQuizRecord) => void;
  onDeleteSavedQuiz: (id: string) => void;
  onOpenCustomQuiz: () => void;
  onBackToLobby: () => void;
}

export const SavedQuizzesView: React.FC<SavedQuizzesViewProps> = ({
  savedQuizzes,
  student,
  onChangeStudent,
  onLaunchSavedQuiz,
  onImportSavedQuiz,
  onDeleteSavedQuiz,
  onOpenCustomQuiz,
  onBackToLobby,
}) => {
  const [quizIdInput, setQuizIdInput] = useState('');
  const [loadingImport, setLoadingImport] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [identityError, setIdentityError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleLoadById = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportError(null);
    setImportSuccess(null);

    if (!quizIdInput.trim()) {
      setImportError('Paste a Saved Quiz ID (e.g., qz_...) to load it.');
      return;
    }

    setLoadingImport(true);
    try {
      const found = await fetchSavedQuizById(quizIdInput);
      if (!found) {
        setImportError(`No saved quiz found with ID "${quizIdInput.trim()}".`);
      } else {
        onImportSavedQuiz(found);
        setImportSuccess(`Loaded "${found.title}" (${found.questionCount} questions) into your library.`);
        setQuizIdInput('');
      }
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Could not fetch saved quiz by ID.'
      );
    } finally {
      setLoadingImport(false);
    }
  };

  const handlePlay = (quiz: SavedQuizRecord) => {
    const cleanName = student.studentName.trim();
    const cleanRoll = student.rollNo.trim();
    const cleanEmail = student.email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setIdentityError('Enter your Name (at least 2 characters) above before launching.');
      return;
    }
    if (cleanRoll.length < 2 || !/^[a-zA-Z0-9_\-/. ]+$/.test(cleanRoll)) {
      setIdentityError('Enter a valid Roll No above (letters, numbers, spaces, -, /, or .).');
      return;
    }
    if (cleanEmail.length < 5 || !EMAIL_PATTERN.test(cleanEmail)) {
      setIdentityError('Enter a valid Email address above to receive your certificate.');
      return;
    }

    setIdentityError(null);
    onLaunchSavedQuiz(quiz);
  };

  const handleCopyId = (id: string) => {
    void navigator.clipboard.writeText(id);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-pop-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Personal Quiz Library · {savedQuizzes.length} Saved Deck
            {savedQuizzes.length === 1 ? '' : 's'}
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Saved Quizzes
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Setup</span>
          </button>
          <button
            type="button"
            onClick={onOpenCustomQuiz}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create &amp; Save Quiz</span>
          </button>
        </div>
      </div>

      {/* Student Identity Check-in */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="supra-trd-stripe h-1 w-full" aria-hidden="true" />
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Student Details for Score &amp; Certificate
            </h2>
            <span className="text-xs text-slate-500">
              Used when launching any saved quiz
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                maxLength={60}
                value={student.studentName}
                onChange={(e) => {
                  setIdentityError(null);
                  onChangeStudent({ ...student, studentName: e.target.value });
                }}
                placeholder="Username / Full Name *"
                aria-label="Username or Full Name"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
              />
            </div>

            <div className="relative">
              <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                maxLength={32}
                value={student.rollNo}
                onChange={(e) => {
                  setIdentityError(null);
                  onChangeStudent({ ...student, rollNo: e.target.value });
                }}
                placeholder="Roll No (e.g. BSCS-045) *"
                aria-label="Roll Number"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
              />
            </div>

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                maxLength={120}
                value={student.email}
                onChange={(e) => {
                  setIdentityError(null);
                  onChangeStudent({ ...student, email: e.target.value });
                }}
                placeholder="Email for Certificate *"
                aria-label="Email Address"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
              />
            </div>
          </div>

          {identityError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-red-900 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
              <span>{identityError}</span>
            </div>
          )}
        </div>
      </section>

      {/* Load Shared / Cloud Saved Quiz by ID */}
      <form
        onSubmit={handleLoadById}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={quizIdInput}
              onChange={(e) => setQuizIdInput(e.target.value)}
              placeholder="Paste a Saved Quiz ID (e.g. qz_1764...) to load from Firestore..."
              aria-label="Saved Quiz ID"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={loadingImport}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-carbon-950 hover:bg-racing-600 rounded-xl disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {loadingImport ? 'Loading Quiz...' : 'Load Saved Quiz ID'}
          </button>
        </div>

        {loadingImport && (
          <SupraDriftLoader
            variant="compact"
            title="Fetching Saved Quiz..."
            subtitle="Loading quiz deck from Firestore"
          />
        )}

        {importError && (
          <p className="text-xs text-red-700 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{importError}</span>
          </p>
        )}
        {importSuccess && (
          <p className="text-xs text-emerald-700 font-semibold">{importSuccess}</p>
        )}
      </form>

      {/* Saved Decks List */}
      {savedQuizzes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-racing-50 text-racing-600 flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900">
              No Saved Quizzes Yet
            </h2>
            <p className="text-sm text-slate-600">
              Upload any PDF, PNG, or JPG study notes in Make Your Own Quiz and click
              Save Quiz to keep decks ready for quick practice.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCustomQuiz}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Make &amp; Save Your First Quiz</span>
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedQuizzes.map((quiz) => (
            <article
              key={quiz.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="bg-carbon-950 text-white px-6 py-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-boost-400 truncate">
                    {quiz.subject}
                  </span>
                  <span className="font-mono text-xs font-semibold text-racing-400 tabular-nums shrink-0">
                    {quiz.questionCount} MCQs
                  </span>
                </div>

                <div className="p-6 space-y-3">
                  <p className="text-xs text-slate-500">
                    {quiz.difficulty} · {quiz.tone} · By {quiz.creatorName}
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-900 leading-snug">
                    {quiz.title}
                  </h3>
                  <div className="flex items-center justify-between gap-2 pt-1 text-xs font-mono text-slate-500">
                    <span className="truncate">{quiz.id}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyId(quiz.id)}
                      className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-boost-600 hover:underline cursor-pointer shrink-0"
                    >
                      {copiedId === quiz.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy ID</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-6 pb-6 pt-3 flex items-center justify-between gap-3 border-t border-slate-100">
                {confirmDeleteId === quiz.id ? (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteSavedQuiz(quiz.id);
                        setConfirmDeleteId(null);
                      }}
                      className="font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      Confirm Remove
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(quiz.id)}
                    aria-label={`Remove ${quiz.title}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handlePlay(quiz)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Saved Quiz</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
};
