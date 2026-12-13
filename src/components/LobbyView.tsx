import React, { useState, useRef } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  Play,
  Clock,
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
  Gauge,
  Shuffle,
  Award,
  ArrowRight,
} from 'lucide-react';
import { QuestionCategory } from '../data/quizQuestions';
import { PREMADE_QUIZ_PACKS, PremadeQuizPack } from '../data/premadeQuizzes';
import { EMAIL_PATTERN, SavedQuizRecord } from '../firebase';
import { quizAudio } from '../utils/sound';
import { shuffleBidirectional } from '../utils/shuffle';
import { PixelMiniSupraDrift } from './PixelMiniSupraDrift';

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

const HERO_SUPRA_IMG = '/src/assets/images/hero_supra_midnight_1797186681374.jpg';
const ENGINE_2JZ_IMG = '/src/assets/images/supra_turbo_engine_1797186681448.jpg';

const SHUFFLE_DEMO_SEED = [
  { id: 'opt-1', text: 'Sequential Twin-Turbo Spool' },
  { id: 'opt-2', text: '2JZ-GTE Inline-6 Block' },
  { id: 'opt-3', text: '6-Speed Getrag V160' },
  { id: 'opt-4', text: 'Front-Mount Intercooler' },
];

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
  const [boostPsi, setBoostPsi] = useState<number>(8.4);
  const [isDriftBoosted, setIsDriftBoosted] = useState<boolean>(false);
  const [revPulseCount, setRevPulseCount] = useState<number>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [engineImgFailed, setEngineImgFailed] = useState(false);
  const [demoOptions, setDemoOptions] = useState(SHUFFLE_DEMO_SEED);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const rollInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  // Cursor-reactive hero spotlight + soft tilt physics
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 24 });
  const tiltRotateX = useTransform(smoothY, [0, 1], [3, -3]);
  const tiltRotateY = useTransform(smoothX, [0, 1], [-3.5, 3.5]);
  const spotlightLeft = useTransform(smoothX, [0, 1], ['15%', '85%']);
  const spotlightTop = useTransform(smoothY, [0, 1], ['15%', '85%']);

  // Magnetic primary Start CTA coordinates
  const ctaX = useMotionValue(0);
  const ctaY = useMotionValue(0);
  const springCtaX = useSpring(ctaX, { stiffness: 320, damping: 22 });
  const springCtaY = useSpring(ctaY, { stiffness: 320, damping: 22 });

  const categoryOptions: { label: string; value: CategoryFilter }[] = [
    { label: 'All Types', value: 'ALL' },
    { label: 'Conceptual', value: 'Conceptual' },
    { label: 'Critical Thinking', value: 'Critical Thinking' },
    { label: 'Theory', value: 'Theory' },
    { label: 'Scenario-Based', value: 'Scenario-Based' },
  ];

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    pointerX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    pointerY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
  };

  const handleHeroPointerLeave = () => {
    pointerX.set(0.5);
    pointerY.set(0.5);
  };

  const handleCtaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    ctaX.set(Math.max(-10, Math.min(10, dx * 0.14)));
    ctaY.set(Math.max(-6, Math.min(6, dy * 0.14)));
  };

  const handleCtaPointerLeave = () => {
    ctaX.set(0);
    ctaY.set(0);
  };

  const handleRevTurbo = () => {
    quizAudio.playEngineRev();
    setRevPulseCount((c) => c + 1);
    setBoostPsi(24.8);
    setIsDriftBoosted(true);
    window.setTimeout(() => {
      setBoostPsi(11.6);
      setIsDriftBoosted(false);
    }, 1100);
  };

  const handleShuffleDemo = () => {
    setDemoOptions((prev) => shuffleBidirectional(prev));
  };

  const validateStudentIdentity = () => {
    const cleanName = student.studentName.trim();
    const cleanRoll = student.rollNo.trim();
    const cleanEmail = student.email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setValidationError(
        'Please enter your full name / username (at least 2 characters).'
      );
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
    <div className="space-y-12 pb-10">
      {/* FULL-BLEED CINEMATIC TURBO SUPRA HERO STAGE */}
      <section
        ref={heroRef}
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="relative bg-carbon-950 text-white overflow-hidden border-b border-slate-800/90"
      >
        {/* Top TRD Tri-Stripe */}
        <div className="supra-trd-stripe h-1 w-full relative z-20" aria-hidden="true" />

        {/* Full-bleed Drifting Supra Photography + Fallback */}
        {!heroImgFailed ? (
          <img
            src={HERO_SUPRA_IMG}
            alt="Crimson Toyota Supra MK4 drifting through a midnight concrete mountain tunnel"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-[1.02] pointer-events-none select-none"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-carbon-950 via-[#1b1116] to-carbon-900 pointer-events-none"
          />
        )}

        {/* Measured directional WCAG AA scrim + bottom atmospheric depth */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#07090f]/95 via-[#07090f]/80 to-[#07090f]/60 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#07090f] via-transparent to-[#07090f]/45 pointer-events-none"
        />

        {/* Cursor-reactive warm turbo glow spotlight */}
        <motion.div
          aria-hidden="true"
          style={{
            left: spotlightLeft,
            top: spotlightTop,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-radial from-racing-500/20 via-boost-500/10 to-transparent blur-2xl pointer-events-none hidden md:block"
        />

        {/* Subtle compositor-only speed light streaks */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[24%] left-0 w-72 h-px bg-gradient-to-r from-transparent via-boost-400/55 to-transparent animate-hero-streak-1" />
          <div className="absolute bottom-[28%] left-0 w-96 h-px bg-gradient-to-r from-transparent via-racing-400/60 to-transparent animate-hero-streak-2" />
        </div>

        {/* Hero Split Grid (1440px baseline) */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left 7 Columns: Editorial Headline + Interactive 2JZ Turbo Rev Trigger */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 180, damping: 22 }}
              className="lg:col-span-7 flex flex-col justify-between space-y-8"
            >
              <div className="space-y-5">
                <motion.div
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08, type: 'spring', stiffness: 220, damping: 24 }}
                  className="inline-flex items-center gap-3 text-xs sm:text-sm font-medium text-slate-300"
                >
                  <span
                    className="inline-block h-2.5 w-7 rounded-xs supra-trd-stripe shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Toyota Supra MK4 Edition · {PREMADE_QUIZ_PACKS.length} Premade Subjects · Bidirectional Anti-Cheat Shuffle
                  </span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, type: 'spring', stiffness: 190, damping: 22 }}
                  style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.75rem)' }}
                  className="font-display font-bold tracking-tight text-white text-balance leading-[1.08]"
                >
                  Study at Twin-Turbo Speed. Never Memorize Order.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22, type: 'spring', stiffness: 200, damping: 24 }}
                  className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl"
                >
                  Enter your student check-in details to launch curated subject decks,
                  convert lecture notes into custom exams, and earn verified certificates.
                </motion.p>

                {/* Key Features in Bullet Points + Mini Rotating Pixel Drift Supra */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.26, type: 'spring', stiffness: 195, damping: 24 }}
                  className="flex flex-col sm:flex-row sm:items-center gap-6 pt-1"
                >
                  <ul className="space-y-2.5 text-sm text-slate-200 flex-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 bg-boost-400 shrink-0 mt-2" aria-hidden="true" />
                      <span>
                        <strong className="text-white font-semibold">
                          {PREMADE_QUIZ_PACKS.length} Premade Subject Packs:
                        </strong>{' '}
                        Java OOP, SQL, Web, Calculus, Physics &amp; more.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 bg-racing-400 shrink-0 mt-2" aria-hidden="true" />
                      <span>
                        <strong className="text-white font-semibold">
                          PDF &amp; Image Quiz Builder:
                        </strong>{' '}
                        Upload slides or notes to generate up to 50 MCQs.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 bg-boost-400 shrink-0 mt-2" aria-hidden="true" />
                      <span>
                        <strong className="text-white font-semibold">
                          Anti-Cheat Bidirectional Shuffle:
                        </strong>{' '}
                        Randomizes questions &amp; A–D choices every run.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 bg-racing-400 shrink-0 mt-2" aria-hidden="true" />
                      <span>
                        <strong className="text-white font-semibold">
                          Instant PNG &amp; Email Certificates:
                        </strong>{' '}
                        Delivered automatically with roll number &amp; score.
                      </span>
                    </li>
                  </ul>

                  <div className="w-full sm:w-52 shrink-0 space-y-1.5">
                    <PixelMiniSupraDrift
                      boosted={isDriftBoosted}
                      onBoostClick={handleRevTurbo}
                    />
                    <p className="text-[11px] font-mono text-slate-400 text-center tabular-nums">
                      Mini Supra Drift · Click to Boost
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Interactive 2JZ Boost Control + Mode Jump Actions */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 24 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <motion.button
                    type="button"
                    onClick={handleRevTurbo}
                    key={revPulseCount}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    animate={
                      revPulseCount > 0
                        ? { x: [0, -3, 3, -2, 0], transition: { duration: 0.32 } }
                        : undefined
                    }
                    className="inline-flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-carbon-950 bg-boost-400 hover:bg-boost-500 rounded-xl cursor-pointer whitespace-nowrap shrink-0 shadow-lg shadow-boost-500/20"
                  >
                    <Gauge className="w-4 h-4" />
                    <span>Rev 2JZ Turbo</span>
                    <span className="font-mono text-xs font-bold tabular-nums pl-1 border-l border-carbon-950/20">
                      +{boostPsi.toFixed(1)} PSI
                    </span>
                  </motion.button>

                  <button
                    type="button"
                    onClick={onOpenCustomQuiz}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/15 rounded-xl backdrop-blur-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UploadCloud className="w-4 h-4 text-boost-400" />
                    <span>Make Your Own Quiz</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenPremade}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 hover:text-white bg-transparent border border-white/15 hover:border-white/30 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Library className="w-4 h-4 text-racing-400" />
                    <span>Browse {PREMADE_QUIZ_PACKS.length} Premade Packs</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 font-mono tabular-nums">
                  <span>ACTIVE DECK: {activePack.title.toUpperCase()}</span>
                  <span aria-hidden="true">·</span>
                  <span>SAVED QUIZZES: {savedQuizzes.length}</span>
                  <span aria-hidden="true">·</span>
                  <span>KEYS: A–D / 1–4</span>
                </div>
              </motion.div>
            </motion.div>

            {/* Right 5 Columns: Driver Check-In & Magnetic Launch Console */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.18, type: 'spring', stiffness: 185, damping: 22 }}
              style={{
                rotateX: tiltRotateX,
                rotateY: tiltRotateY,
                transformPerspective: 1000,
              }}
              className="lg:col-span-5 flex flex-col justify-center"
            >
              <form
                onSubmit={handleLaunchAttempt}
                noValidate
                className="bg-white text-slate-900 border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xl"
              >
                <div className="supra-trd-stripe h-1.5 w-full" aria-hidden="true" />
                <div className="bg-carbon-900 text-white px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-800">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-boost-400 tracking-wide">
                      Driver Check-In
                    </p>
                    <p className="text-sm text-slate-200 truncate font-medium">
                      {activePack.title}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-racing-400 tabular-nums shrink-0">
                    {matchingCount} MCQs Ready
                  </span>
                </div>

                <div className="p-6 space-y-4">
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
                          onChangeStudent({
                            ...student,
                            studentName: e.target.value,
                          });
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

                  {validationError && (
                    <div
                      role="alert"
                      className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-red-800 flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
                      <span>{validationError}</span>
                    </div>
                  )}

                  {/* Magnetic Cursor-Reactive Primary Launch CTA */}
                  <div
                    onPointerMove={handleCtaPointerMove}
                    onPointerLeave={handleCtaPointerLeave}
                    className="pt-1 relative"
                  >
                    <motion.div style={{ x: springCtaX, y: springCtaY }}>
                      <motion.button
                        type="submit"
                        disabled={matchingCount === 0}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                        className="relative overflow-hidden w-full inline-flex items-center justify-center gap-3 px-6 py-4 text-base font-bold text-white bg-racing-600 rounded-xl shadow-lg shadow-racing-600/25 hover:bg-racing-700 disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-racing-600 whitespace-nowrap shrink-0"
                      >
                        <motion.span
                          aria-hidden="true"
                          className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 pointer-events-none"
                          initial={{ x: '-140%' }}
                          animate={{ x: ['-140%', '340%'] }}
                          transition={{
                            duration: 2.5,
                            repeat: Infinity,
                            repeatDelay: 1.4,
                            ease: 'easeInOut',
                          }}
                        />
                        <Play className="w-5 h-5 fill-current relative z-10" />
                        <span className="relative z-10">
                          Start Quiz ({matchingCount} Questions)
                        </span>
                      </motion.button>
                    </motion.div>
                  </div>

                  <p className="text-xs text-slate-500 text-center font-mono tabular-nums">
                    +100 Base · +25 Streak · Questions &amp; A–D Options Shuffled Every Run
                  </p>
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER (1440px Baseline Alignment) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Full-Width Quantitative Spec Strip (Adjacent below Hero) */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ type: 'spring', stiffness: 190, damping: 24 }}
          className="bg-white border border-slate-200 rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
        >
          <div className="p-6 space-y-1">
            <span className="text-xs font-medium text-slate-500 block">
              Premade Subjects
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {PREMADE_QUIZ_PACKS.length} Decks
            </span>
          </div>
          <div className="p-6 space-y-1">
            <span className="text-xs font-medium text-slate-500 block">
              Anti-Pattern Protection
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-racing-600 tabular-nums">
              100% Shuffled
            </span>
          </div>
          <div className="p-6 space-y-1">
            <span className="text-xs font-medium text-slate-500 block">
              Notes &amp; PDF Builder
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              Up to 50 MCQs
            </span>
          </div>
          <div className="p-6 space-y-1">
            <span className="text-xs font-medium text-slate-500 block">
              Verified Credentials
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-boost-600 tabular-nums">
              PNG + Email
            </span>
          </div>
        </motion.section>

        {/* Deck Customization & Quick-Launch Controls */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: 'spring', stiffness: 190, damping: 24 }}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6"
        >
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
                    className="text-xs font-semibold text-racing-600 hover:underline cursor-pointer"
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
                      soundEnabled: !config.soundEnabled,
                    })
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
        </motion.section>

        {/* ASYMMETRIC CAPABILITIES BENTO GRID (Editorial 7 + 5 Split) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Marquee 7-Col Feature Card: 2JZ Engine Visual + Custom PDF/Image Quiz Builder */}
          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            whileHover={{ y: -3 }}
            className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-carbon-950 text-white border border-slate-800 min-h-[380px] flex flex-col justify-end"
          >
            {!engineImgFailed ? (
              <img
                src={ENGINE_2JZ_IMG}
                alt="Twin-turbocharged 2JZ inline-six engine bay with crimson valve cover and billet intake"
                referrerPolicy="no-referrer"
                onError={() => setEngineImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none select-none"
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-carbon-950 via-racing-950 to-carbon-900"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#07090f] via-[#07090f]/70 to-transparent pointer-events-none"
            />

            <div className="relative z-10 p-6 sm:p-8 space-y-4">
              <p className="font-mono text-xs font-semibold text-boost-400">
                01. PDF, PNG &amp; JPG Study Engine
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance leading-tight">
                Turn Any Lecture Slides or Handwritten Notes Into an Exam
              </h2>
              <ul className="space-y-2 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 bg-boost-400 shrink-0 mt-2" aria-hidden="true" />
                  <span>Drag and drop up to 5 PDF, PNG, or JPG study files at once.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 bg-boost-400 shrink-0 mt-2" aria-hidden="true" />
                  <span>Choose Conceptual, Critical Thinking, or Theory focus and difficulty.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 bg-boost-400 shrink-0 mt-2" aria-hidden="true" />
                  <span>Generate and save up to 50 original MCQs to your Saved Quizzes library.</span>
                </li>
              </ul>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenCustomQuiz}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Open Quiz Builder</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.article>

          {/* Right 5-Col Stacked Feature Modules */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Interactive Live Bidirectional Shuffle Demo Card */}
            <motion.article
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.08, type: 'spring', stiffness: 185, damping: 24 }}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex-1 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-racing-600">
                    02. Bidirectional Anti-Pattern Shuffle
                  </span>
                  <button
                    type="button"
                    onClick={handleShuffleDemo}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-racing-600" />
                    <span>Test Shuffle</span>
                  </button>
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Questions &amp; Options Randomized Every Launch
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-600 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-racing-600 shrink-0 mt-2" aria-hidden="true" />
                    <span>Shuffles question sequence forward and backward on every attempt.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-racing-600 shrink-0 mt-2" aria-hidden="true" />
                    <span>Re-maps answer letters (A–D) dynamically so patterns cannot be memorized.</span>
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {demoOptions.map((item, idx) => (
                  <motion.div
                    layout
                    key={item.id}
                    transition={{ type: 'spring', stiffness: 350, damping: 26 }}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-2 text-xs text-slate-700"
                  >
                    <span className="font-mono font-bold text-racing-600 shrink-0">
                      {['A', 'B', 'C', 'D'][idx]}
                    </span>
                    <span className="truncate font-medium">{item.text}</span>
                  </motion.div>
                ))}
              </div>
            </motion.article>

            {/* Instant Emailed Certificates & Saved Library Card */}
            <motion.article
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: 0.14, type: 'spring', stiffness: 185, damping: 24 }}
              className="bg-carbon-950 text-white border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <span className="font-mono text-xs font-semibold text-boost-400 block">
                  03. Verified Certificates &amp; Cloud Sync
                </span>
                <h3 className="font-display text-xl font-bold text-white">
                  Instant PNG &amp; Inbox Credentials
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-boost-400 shrink-0 mt-2" aria-hidden="true" />
                    <span>Automatically emails a stamped credential with accuracy, score, and ID.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-boost-400 shrink-0 mt-2" aria-hidden="true" />
                    <span>One-click high-res PNG certificate download and instructor scoreboard sync.</span>
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <span className="inline-flex items-center gap-2 text-xs text-slate-300 font-mono tabular-nums">
                  <Award className="w-4 h-4 text-boost-400" />
                  <span>ID-Verified Delivery</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenSavedQuizzes}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-boost-400 hover:text-boost-500 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Open Saved Library</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.article>
          </div>
        </section>
      </main>
    </div>
  );
};
