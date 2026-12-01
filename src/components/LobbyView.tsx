import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Play,
  Clock,
  Shuffle,
  Volume2,
  VolumeX,
  Layers,
  User,
  Hash,
  Mail,
  AlertCircle,
  UploadCloud,
  Bookmark,
  Library,
} from 'lucide-react';
import { QuestionCategory } from '../data/quizQuestions';
import { PREMADE_QUIZ_PACKS, PremadeQuizPack } from '../data/premadeQuizzes';
import { EMAIL_PATTERN, SavedQuizRecord } from '../firebase';

export type LectureFilter = string;
export type CategoryFilter = 'ALL' | QuestionCategory;

export interface QuizConfig {
  selectedPackId: string;
  categoryFilter: CategoryFilter;
  timedMode: boolean;
  shuffleQuestions: boolean;
  soundEnabled: boolean;
}

export interface StudentIdentity {
  studentName: string;
  rollNo: string;
  email: string;
}

interface LobbyViewProps {
  config: QuizConfig;
  student: StudentIdentity;
  activePack: PremadeQuizPack;
  savedQuizzes: SavedQuizRecord[];
  matchingCount: number;
  onChangeConfig: (next: QuizConfig) => void;
  onChangeStudent: (next: StudentIdentity) => void;
  onStartQuiz: () => void;
  onLaunchSavedQuiz: (quiz: SavedQuizRecord) => void;
  onOpenPremade: () => void;
  onOpenCustomQuiz: () => void;
  onOpenSavedQuizzes: () => void;
  onOpenBank: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  config,
  student,
  activePack,
  savedQuizzes,
  matchingCount,
  onChangeConfig,
  onChangeStudent,
  onStartQuiz,
  onLaunchSavedQuiz,
  onOpenPremade,
  onOpenCustomQuiz,
  onOpenSavedQuizzes,
  onOpenBank,
}) => {
  const [validationError, setValidationError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const rollInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const categoryOptions: { label: string; value: CategoryFilter }[] = [
    { label: 'All Types', value: 'ALL' },
    { label: 'Conceptual', value: 'Conceptual' },
    { label: 'Critical Thinking', value: 'Critical Thinking' },
    { label: 'Theory', value: 'Theory' },
    { label: 'Scenario-Based', value: 'Scenario-Based' },
  ];

  const validateStudentIdentity = () => {
    const cleanName = student.studentName.trim();
    const cleanRoll = student.rollNo.trim();
    const cleanEmail = student.email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setValidationError('Please enter your full name / username (at least 2 characters).');
      nameInputRef.current?.focus();
      return false;
    }
    if (cleanRoll.length < 2) {
      setValidationError('Please enter your Roll No (at least 2 characters).');
      rollInputRef.current?.focus();
      return false;
    }
    if (!/^[a-zA-Z0-9_\-/. ]+$/.test(cleanRoll)) {
      setValidationError(
        'Roll No may only contain letters, numbers, spaces, hyphens (-), slashes (/), or periods (.).'
      );
      rollInputRef.current?.focus();
      return false;
    }
    if (cleanEmail.length < 5 || !EMAIL_PATTERN.test(cleanEmail)) {
      setValidationError(
        'Please enter a valid email address so we can issue your Quizera certificate.'
      );
      emailInputRef.current?.focus();
      return false;
    }

    setValidationError(null);
    return true;
  };

  const handleLaunchAttempt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStudentIdentity()) return;
    onStartQuiz();
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-12">
      {/* Centered Hero + Student Entry & Animated Start Quiz CTA */}
      <section className="max-w-3xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center justify-center gap-2.5 text-sm font-medium text-slate-600">
          <span className="inline-block h-2.5 w-6 rounded-xs bmw-m-stripe" aria-hidden="true" />
          <span>
            Quizera · Multi-Subject Student Quiz Studio · {PREMADE_QUIZ_PACKS.length} Premade Packs
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 text-balance leading-[1.12]">
          Master Any Subject With Premade &amp; Custom Quizzes
        </h1>

        <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Enter your name, roll number, and email below to launch a premade quiz, create
          and save custom quizzes from your notes, and earn an emailed Quizera certificate.
        </p>

        {/* Centered Student Registration + Highlighted Start Quiz Card */}
        <form
          onSubmit={handleLaunchAttempt}
          noValidate
          className="bg-white border border-slate-200 rounded-2xl overflow-hidden text-left mt-4 shadow-sm"
        >
          <div className="bmw-m-stripe h-1.5 w-full" aria-hidden="true" />
          <div className="bg-carbon-950 text-white px-6 sm:px-8 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-mcyan-500 uppercase tracking-wider">
                Student Quiz Check-In
              </p>
              <p className="text-sm text-slate-300 truncate">
                Active Deck: {activePack.title}
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-racing-400 tabular-nums shrink-0">
              {matchingCount} MCQs Ready
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="student-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Username / Name <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={nameInputRef}
                    id="student-name"
                    type="text"
                    required
                    maxLength={60}
                    value={student.studentName}
                    onChange={(e) => {
                      setValidationError(null);
                      onChangeStudent({ ...student, studentName: e.target.value });
                    }}
                    placeholder="e.g. Ali Raza"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="student-roll"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Roll No <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={rollInputRef}
                    id="student-roll"
                    type="text"
                    required
                    maxLength={32}
                    value={student.rollNo}
                    onChange={(e) => {
                      setValidationError(null);
                      onChangeStudent({ ...student, rollNo: e.target.value });
                    }}
                    placeholder="e.g. BSCS-2024-045"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="student-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email (For Certificate) <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={emailInputRef}
                    id="student-email"
                    type="email"
                    required
                    maxLength={120}
                    value={student.email}
                    onChange={(e) => {
                      setValidationError(null);
                      onChangeStudent({ ...student, email: e.target.value });
                    }}
                    placeholder="e.g. ali@university.edu"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600 focus:bg-white transition-colors"
                  />
                </div>
              </div>
            </div>

            {validationError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Centered Animated Highlighted Start Quiz Button */}
            <div className="flex flex-col items-center justify-center pt-2 gap-3">
              <div className="relative inline-flex items-center justify-center">
                <motion.span
                  aria-hidden="true"
                  className="absolute -inset-1.5 rounded-2xl bg-racing-500/25 pointer-events-none"
                  animate={{
                    scale: [1, 1.05, 1],
                    opacity: [0.55, 0.9, 0.55],
                  }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />

                <motion.button
                  type="submit"
                  disabled={matchingCount === 0}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="relative overflow-hidden inline-flex items-center justify-center gap-3 px-10 py-4 text-base sm:text-lg font-bold text-white bg-racing-600 rounded-xl shadow-lg shadow-racing-600/25 hover:bg-racing-700 disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-racing-600 whitespace-nowrap shrink-0"
                >
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 pointer-events-none"
                    initial={{ x: '-140%' }}
                    animate={{ x: ['-140%', '320%'] }}
                    transition={{
                      duration: 2.6,
                      repeat: Infinity,
                      repeatDelay: 1.2,
                      ease: 'easeInOut',
                    }}
                  />
                  <Play className="w-5 h-5 fill-current relative z-10" />
                  <span className="relative z-10">
                    Start Quiz ({matchingCount} Questions)
                  </span>
                </motion.button>
              </div>

              <p className="text-xs text-slate-500 font-mono tabular-nums">
                +100 Base · +25 Streak Bonus · Keyboard: A–D / 1–4 &amp; Enter
              </p>

              {/* Quick Mode Navigation Row */}
              <div className="pt-3 border-t border-slate-100 w-full flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenPremade}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Library className="w-4 h-4 text-mblue-600" />
                  <span>Premade Quizzes ({PREMADE_QUIZ_PACKS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCustomQuiz}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-carbon-950 border border-slate-800 rounded-xl hover:bg-mblue-600 hover:border-mblue-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <UploadCloud className="w-4 h-4 text-mcyan-500" />
                  <span>Make Your Own Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSavedQuizzes}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-racing-700 bg-racing-50 border border-racing-200 rounded-xl hover:bg-racing-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>Saved Quizzes ({savedQuizzes.length})</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* Deck Customization & Secondary Actions */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-4 flex-1">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="block text-xs font-semibold text-slate-600">
                  Select Premade Quiz Subject
                </span>
                <button
                  type="button"
                  onClick={onOpenPremade}
                  className="text-xs font-semibold text-mblue-600 hover:underline cursor-pointer"
                >
                  View All Details
                </button>
              </div>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {PREMADE_QUIZ_PACKS.map((pack) => {
                  const active = config.selectedPackId === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, selectedPackId: pack.id })
                      }
                      className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {pack.title} ({pack.questions.length})
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-600 mb-2">
                Question Focus
              </span>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {categoryOptions.map((opt) => {
                  const active = config.categoryFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, categoryFilter: opt.value })
                      }
                      className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ ...config, timedMode: !config.timedMode })
                }
                aria-pressed={config.timedMode}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.timedMode
                    ? 'bg-racing-50 border-racing-200 text-racing-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>35s Timer: {config.timedMode ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    shuffleQuestions: !config.shuffleQuestions,
                  })
                }
                aria-pressed={config.shuffleQuestions}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.shuffleQuestions
                    ? 'bg-racing-50 border-racing-200 text-racing-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Shuffle className="w-4 h-4" />
                <span>Shuffle: {config.shuffleQuestions ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ ...config, soundEnabled: !config.soundEnabled })
                }
                aria-pressed={config.soundEnabled}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.soundEnabled
                    ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    : 'bg-slate-100 border-slate-200 text-slate-500'
                }`}
              >
                {config.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
                <span>Audio: {config.soundEnabled ? 'On' : 'Muted'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenSavedQuizzes}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bookmark className="w-4 h-4 text-slate-500" />
                <span>Saved Quizzes</span>
              </button>
              <button
                type="button"
                onClick={onOpenBank}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Layers className="w-4 h-4 text-slate-500" />
                <span>Question Bank</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Saved Quizzes Strip if user has saved decks */}
        {savedQuizzes.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Quick-Launch Your Saved Quizzes
              </span>
              <button
                type="button"
                onClick={onOpenSavedQuizzes}
                className="text-xs font-semibold text-racing-600 hover:underline cursor-pointer"
              >
                Manage All ({savedQuizzes.length})
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {savedQuizzes.slice(0, 4).map((quiz) => (
                <button
                  key={quiz.id}
                  type="button"
                  onClick={() => {
                    if (validateStudentIdentity()) {
                      onLaunchSavedQuiz(quiz);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl hover:border-racing-400 hover:bg-racing-50/40 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-3 h-3 text-racing-600 fill-current" />
                  <span>
                    {quiz.title} ({quiz.questionCount})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Full-width 3-column Universal Student Platform Summary Row */}
      <section className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-2.5">
          <div className="h-1 w-10 rounded-full bg-mcyan-500" aria-hidden="true" />
          <p className="text-xs font-semibold text-mblue-600">
            {PREMADE_QUIZ_PACKS.length} Premade Student Decks
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Multi-Subject Premade Quizzes
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Practice anytime across Data Structures, Databases &amp; SQL, Web Engineering,
            Mathematics, Physics, and Java OOP with instant explanations and hints.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="h-1 w-10 rounded-full bg-mblue-500" aria-hidden="true" />
          <p className="text-xs font-semibold text-mblue-600">PDF · PNG · JPG Builder</p>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Make Your Own &amp; Save Quizzes
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Upload your own lecture slides or handwritten study pages, pick difficulty and
            tone (up to 50 MCQs), and save generated quizzes to replay or share by ID.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="h-1 w-10 rounded-full bg-racing-500" aria-hidden="true" />
          <p className="text-xs font-semibold text-racing-600">Certificates &amp; Score Sync</p>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Scoreboard &amp; Email Certificates
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Completed quizzes record your Username, Roll No, Email, and Score, and generate
            a verified Quizera certificate ready for PNG download or email sharing.
          </p>
        </div>
      </section>
    </main>
  );
};
