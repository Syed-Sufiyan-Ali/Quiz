import React, { useState, useMemo } from 'react';
import { Play, Search, ArrowLeft, User, Hash, Mail, AlertCircle, BookOpenCheck } from 'lucide-react';
import {
  PREMADE_QUIZ_PACKS,
  PremadeQuizPack,
  PremadeSubject,
} from '../data/premadeQuizzes';
import { StudentIdentity } from './LobbyView';
import { EMAIL_PATTERN } from '../firebase';

interface PremadeQuizzesViewProps {
  student: StudentIdentity;
  onChangeStudent: (next: StudentIdentity) => void;
  onStartPack: (pack: PremadeQuizPack) => void;
  onOpenCustomQuiz: () => void;
  onBackToLobby: () => void;
}

const SUBJECT_FILTERS: ('ALL' | PremadeSubject)[] = [
  'ALL',
  'Computer Science',
  'Databases & SQL',
  'Web Engineering',
  'Mathematics',
  'Science & Engineering',
];

export const PremadeQuizzesView: React.FC<PremadeQuizzesViewProps> = ({
  student,
  onChangeStudent,
  onStartPack,
  onOpenCustomQuiz,
  onBackToLobby,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'ALL' | PremadeSubject>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [identityError, setIdentityError] = useState<string | null>(null);

  const filteredPacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PREMADE_QUIZ_PACKS.filter((pack) => {
      const matchSubject = subjectFilter === 'ALL' || pack.subject === subjectFilter;
      const matchSearch =
        q === '' ||
        pack.title.toLowerCase().includes(q) ||
        pack.subject.toLowerCase().includes(q) ||
        pack.description.toLowerCase().includes(q);
      return matchSubject && matchSearch;
    });
  }, [subjectFilter, searchQuery]);

  const handleLaunchPack = (pack: PremadeQuizPack) => {
    const cleanName = student.studentName.trim();
    const cleanRoll = student.rollNo.trim();
    const cleanEmail = student.email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setIdentityError('Enter your Name (at least 2 characters) above before starting a quiz.');
      return;
    }
    if (cleanRoll.length < 2 || !/^[a-zA-Z0-9_\-/. ]+$/.test(cleanRoll)) {
      setIdentityError('Enter a valid Roll No above (letters, numbers, spaces, -, /, or .).');
      return;
    }
    if (cleanEmail.length < 5 || !EMAIL_PATTERN.test(cleanEmail)) {
      setIdentityError('Enter a valid Email address above so Quizera can issue your certificate.');
      return;
    }

    setIdentityError(null);
    onStartPack(pack);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-pop-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Multi-Subject Student Library · {PREMADE_QUIZ_PACKS.length} Ready-to-Play Decks
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Premade Quizzes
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
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-carbon-950 hover:bg-racing-600 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Make Your Own Quiz</span>
          </button>
        </div>
      </div>

      {/* Student Identity Strip (for Score & Certificate Recording) */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="supra-trd-stripe h-1 w-full" aria-hidden="true" />
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Student Details for Score &amp; Certificate
            </h2>
            <span className="text-xs text-slate-500">
              Required once to record scores and prepare your Quizera certificate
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

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {SUBJECT_FILTERS.map((subj) => {
            const active = subjectFilter === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {subj === 'ALL' ? 'All Subjects' : subj}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subjects or topics..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-racing-500"
          />
        </div>
      </div>

      {/* Premade Quizzes Grid */}
      {filteredPacks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          No premade quizzes match that subject or search filter.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPacks.map((pack) => (
            <article
              key={pack.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="bg-carbon-950 text-white px-6 py-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-boost-400 truncate">
                    {pack.subject}
                  </span>
                  <span className="font-mono text-xs font-semibold text-racing-400 tabular-nums shrink-0">
                    {pack.questions.length} MCQs
                  </span>
                </div>

                <div className="p-6 space-y-3">
                  <p className="text-xs text-slate-500">
                    {pack.difficulty} Difficulty · Conceptual, Theory &amp; Scenarios
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-900 leading-snug">
                    {pack.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {pack.description}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <BookOpenCheck className="w-3.5 h-3.5 text-boost-600" />
                  <span>Ready to Launch</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleLaunchPack(pack)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Quiz</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
};
