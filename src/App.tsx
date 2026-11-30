import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { QUIZ_QUESTIONS, QuizQuestion } from './data/quizQuestions';
import { TopBar, AppView } from './components/TopBar';
import { LobbyView, QuizConfig, StudentIdentity } from './components/LobbyView';
import { QuizStage, QuestionAttempt } from './components/QuizStage';
import { ResultsView } from './components/ResultsView';
import { QuestionBankView } from './components/QuestionBankView';
import { StudyReferenceView } from './components/StudyReferenceView';
import { AdminPanelView } from './components/AdminPanelView';
import {
  CustomQuizBuilder,
  CustomTone,
  CustomDifficulty,
} from './components/CustomQuizBuilder';
import { S1000RRRevLoader } from './components/S1000RRRevLoader';
import { quizAudio } from './utils/sound';
import {
  auth,
  ADMIN_EMAIL,
  EMAIL_PATTERN,
  submitQuizScore,
  consumeAdminRedirectResult,
} from './firebase';

const QUESTION_TIME_LIMIT = 35;

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface ActiveSessionMeta {
  lectureLabel: string;
  categoryLabel: 'ALL' | 'Conceptual' | 'Critical Thinking' | 'Theory' | 'Scenario-Based';
}

export default function App() {
  const [view, setView] = useState<AppView>(() => {
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('view') === 'admin'
    ) {
      return 'ADMIN';
    }
    return 'LOBBY';
  });
  const [student, setStudent] = useState<StudentIdentity>({
    studentName: '',
    rollNo: '',
    email: '',
  });
  const [config, setConfig] = useState<QuizConfig>({
    lectureFilter: 'ALL',
    categoryFilter: 'ALL',
    timedMode: false,
    shuffleQuestions: false,
    soundEnabled: true,
  });

  const [activeDeck, setActiveDeck] = useState<QuizQuestion[]>(QUIZ_QUESTIONS);
  const [activeMeta, setActiveMeta] = useState<ActiveSessionMeta>({
    lectureLabel: 'ALL',
    categoryLabel: 'ALL',
  });
  const [certificateId, setCertificateId] = useState<string>(
    `QZ-${Date.now().toString(36).toUpperCase()}`
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempts, setAttempts] = useState<Record<number, QuestionAttempt>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<number>>(new Set());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lifelinesLeft, setLifelinesLeft] = useState(3);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_LIMIT);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const hasSubmittedRef = useRef(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [redirectAuthError, setRedirectAuthError] = useState<unknown>(null);
  const [, setAuthVersion] = useState(0);

  const [showIntroSplash, setShowIntroSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  });
  const [launchOverlaySubtitle, setLaunchOverlaySubtitle] = useState<string | null>(null);
  const launchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!showIntroSplash) return;
    const t = window.setTimeout(() => setShowIntroSplash(false), 1000);
    return () => window.clearTimeout(t);
  }, [showIntroSplash]);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    consumeAdminRedirectResult()
      .then((res) => {
        if (res?.user) {
          setView('ADMIN');
        }
      })
      .catch((err) => {
        setRedirectAuthError(err);
        setView('ADMIN');
      });
    return () => unsubscribe();
  }, []);

  const isAdminSignedIn =
    Boolean(currentUser) &&
    currentUser?.email?.toLowerCase() === ADMIN_EMAIL &&
    currentUser?.emailVerified === true;

  // Sync audio preference
  useEffect(() => {
    quizAudio.enabled = config.soundEnabled;
  }, [config.soundEnabled]);

  const filteredQuestions = useMemo(() => {
    return QUIZ_QUESTIONS.filter((q) => {
      const matchLecture =
        config.lectureFilter === 'ALL' || q.lecture === config.lectureFilter;
      const matchCategory =
        config.categoryFilter === 'ALL' || q.category === config.categoryFilter;
      return matchLecture && matchCategory;
    });
  }, [config.lectureFilter, config.categoryFilter]);

  const startSession = useCallback(
    (customDeck?: QuizQuestion[], customMeta?: ActiveSessionMeta) => {
      if (
        student.studentName.trim().length < 2 ||
        student.rollNo.trim().length < 2 ||
        !EMAIL_PATTERN.test(student.email.trim())
      ) {
        setView('LOBBY');
        return;
      }

      const baseDeck = customDeck ?? filteredQuestions;
      if (baseDeck.length === 0) return;

      const preparedDeck = config.shuffleQuestions
        ? shuffleArray(baseDeck)
        : [...baseDeck];

      hasSubmittedRef.current = false;
      setSaveStatus('idle');
      setSaveError(null);
      setCertificateId(
        `QZ-${Date.now().toString(36).toUpperCase()}-${Math.random()
          .toString(36)
          .slice(2, 6)
          .toUpperCase()}`
      );
      setActiveDeck(preparedDeck);
      setActiveMeta(
        customMeta ?? {
          lectureLabel: config.lectureFilter,
          categoryLabel: config.categoryFilter,
        }
      );
      setCurrentIndex(0);
      setAttempts({});
      setFlaggedIds(new Set());
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setLifelinesLeft(3);
      setTimeLeft(QUESTION_TIME_LIMIT);
      setElapsedSeconds(0);

      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
        launchTimerRef.current = null;
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      quizAudio.playEngineRev();

      if (prefersReduced) {
        setView('PLAYING');
        return;
      }

      const deckLabel =
        customMeta?.lectureLabel && customMeta.lectureLabel !== 'ALL'
          ? customMeta.lectureLabel
          : config.lectureFilter === 'ALL'
            ? 'OOP Class 18 & Class 19'
            : config.lectureFilter;

      setLaunchOverlaySubtitle(
        `${preparedDeck.length} MCQs · ${deckLabel} · Rider ${student.studentName.trim()}`
      );

      launchTimerRef.current = window.setTimeout(() => {
        setLaunchOverlaySubtitle(null);
        setView('PLAYING');
        launchTimerRef.current = null;
      }, 950);
    },
    [filteredQuestions, config.shuffleQuestions, config.lectureFilter, config.categoryFilter, student]
  );

  const handleLaunchCustomQuiz = useCallback(
    (payload: {
      subjectTitle: string;
      tone: CustomTone;
      difficulty: CustomDifficulty;
      questions: QuizQuestion[];
    }) => {
      startSession(payload.questions, {
        lectureLabel: `${payload.subjectTitle} (${payload.difficulty})`.slice(0, 80),
        categoryLabel: payload.tone,
      });
    },
    [startSession]
  );

  const persistScore = useCallback(async () => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setSaveStatus('saving');
    setSaveError(null);

    const correctCount = activeDeck.filter(
      (q) => attempts[q.id]?.selectedIndex === q.correctIndex
    ).length;
    const accuracy =
      activeDeck.length > 0
        ? Math.round((correctCount / activeDeck.length) * 100)
        : 0;

    try {
      await submitQuizScore({
        studentName: student.studentName,
        rollNo: student.rollNo,
        email: student.email,
        score,
        correctCount,
        totalQuestions: activeDeck.length,
        accuracy,
        bestStreak,
        elapsedSeconds,
        lectureFilter: activeMeta.lectureLabel,
        categoryFilter: activeMeta.categoryLabel,
      });
      setSaveStatus('saved');
    } catch (err) {
      hasSubmittedRef.current = false;
      setSaveStatus('error');
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save score right now.'
      );
    }
  }, [
    activeDeck,
    attempts,
    student,
    score,
    bestStreak,
    elapsedSeconds,
    activeMeta,
  ]);

  const finishSession = useCallback(() => {
    quizAudio.playComplete();
    setView('RESULTS');
    void persistScore();
  }, [persistScore]);

  // Total session elapsed timer
  useEffect(() => {
    if (view !== 'PLAYING') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [view]);

  // Per-question countdown timer (when timedMode is enabled)
  const currentQuestion = activeDeck[currentIndex];
  const currentAttempt = currentQuestion ? attempts[currentQuestion.id] : undefined;
  const isCurrentResolved =
    currentAttempt !== undefined &&
    (currentAttempt.selectedIndex !== null || Boolean(currentAttempt.timedOut));

  useEffect(() => {
    if (view !== 'PLAYING' || !config.timedMode || isCurrentResolved || !currentQuestion) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          quizAudio.playIncorrect();
          setStreak(0);
          setAttempts((prevAttempts) => ({
            ...prevAttempts,
            [currentQuestion.id]: {
              ...prevAttempts[currentQuestion.id],
              selectedIndex: null,
              timedOut: true,
              pointsEarned: 0,
            },
          }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [view, config.timedMode, isCurrentResolved, currentQuestion]);

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (!currentQuestion || isCurrentResolved) return;

      const isRight = optionIndex === currentQuestion.correctIndex;
      let earned = 0;

      if (isRight) {
        const nextStreak = streak + 1;
        const streakBonus = Math.min((nextStreak - 1) * 25, 100);
        const speedBonus = config.timedMode ? Math.round(timeLeft * 1.5) : 0;
        const hintPenalty = currentAttempt?.usedHint ? 15 : 0;
        earned = Math.max(50, 100 + streakBonus + speedBonus - hintPenalty);

        setScore((prev) => prev + earned);
        setStreak(nextStreak);
        setBestStreak((prev) => Math.max(prev, nextStreak));
        quizAudio.playCorrect();
      } else {
        setStreak(0);
        quizAudio.playIncorrect();
      }

      setAttempts((prev) => ({
        ...prev,
        [currentQuestion.id]: {
          ...prev[currentQuestion.id],
          selectedIndex: optionIndex,
          timedOut: false,
          pointsEarned: earned,
        },
      }));
    },
    [
      currentQuestion,
      isCurrentResolved,
      streak,
      config.timedMode,
      timeLeft,
      currentAttempt?.usedHint,
    ]
  );

  const handleUseFiftyFifty = useCallback(() => {
    if (!currentQuestion || isCurrentResolved || lifelinesLeft <= 0) return;
    if ((currentAttempt?.eliminatedIndices?.length ?? 0) > 0) return;

    const wrongIndices = [0, 1, 2, 3].filter(
      (i) => i !== currentQuestion.correctIndex
    );
    const toEliminate = shuffleArray(wrongIndices).slice(0, 2);

    setLifelinesLeft((prev) => Math.max(0, prev - 1));
    setAttempts((prev) => {
      const existing = prev[currentQuestion.id] ?? {
        selectedIndex: null,
        pointsEarned: 0,
      };
      return {
        ...prev,
        [currentQuestion.id]: {
          ...existing,
          eliminatedIndices: toEliminate,
        },
      };
    });
  }, [currentQuestion, isCurrentResolved, lifelinesLeft, currentAttempt]);

  const handleToggleHint = useCallback(() => {
    if (!currentQuestion || isCurrentResolved) return;
    setAttempts((prev) => {
      const existing = prev[currentQuestion.id] ?? {
        selectedIndex: null,
        pointsEarned: 0,
      };
      return {
        ...prev,
        [currentQuestion.id]: {
          ...existing,
          usedHint: true,
        },
      };
    });
  }, [currentQuestion, isCurrentResolved]);

  const handleToggleFlag = useCallback((questionId: number) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }, []);

  const jumpToQuestion = useCallback((index: number) => {
    setCurrentIndex(index);
    setTimeLeft(QUESTION_TIME_LIMIT);
  }, []);

  const handleNext = useCallback(() => {
    if (currentIndex < activeDeck.length - 1) {
      jumpToQuestion(currentIndex + 1);
    }
  }, [currentIndex, activeDeck.length, jumpToQuestion]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      jumpToQuestion(currentIndex - 1);
    }
  }, [currentIndex, jumpToQuestion]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {showIntroSplash && (
        <S1000RRRevLoader
          variant="fullscreen"
          title="Warming Up Quizera"
          subtitle="BMW S1000RR M Motorsport Edition"
          onSkip={() => setShowIntroSplash(false)}
        />
      )}

      {launchOverlaySubtitle && (
        <S1000RRRevLoader
          variant="fullscreen"
          title="Full Throttle Launch"
          subtitle={launchOverlaySubtitle}
          onSkip={() => {
            if (launchTimerRef.current !== null) {
              window.clearTimeout(launchTimerRef.current);
              launchTimerRef.current = null;
            }
            setLaunchOverlaySubtitle(null);
            setView('PLAYING');
          }}
        />
      )}

      <TopBar
        currentView={view}
        onNavigate={(nextView) => setView(nextView)}
        isAdminSignedIn={isAdminSignedIn}
      />

      <div className="flex-1">
        {view === 'LOBBY' && (
          <LobbyView
            config={config}
            student={student}
            matchingCount={filteredQuestions.length}
            onChangeConfig={setConfig}
            onChangeStudent={setStudent}
            onStartQuiz={() => startSession()}
            onOpenCustomQuiz={() => setView('CREATE')}
            onOpenStudy={() => setView('STUDY')}
            onOpenBank={() => setView('BANK')}
          />
        )}

        {view === 'CREATE' && (
          <CustomQuizBuilder
            student={student}
            onChangeStudent={setStudent}
            onLaunchCustomQuiz={handleLaunchCustomQuiz}
            onBackToLobby={() => setView('LOBBY')}
          />
        )}

        {view === 'PLAYING' && currentQuestion && (
          <QuizStage
            studentName={student.studentName}
            rollNo={student.rollNo}
            questions={activeDeck}
            currentIndex={currentIndex}
            attempts={attempts}
            flaggedIds={flaggedIds}
            score={score}
            streak={streak}
            lifelinesLeft={lifelinesLeft}
            timedMode={config.timedMode}
            timeLeft={timeLeft}
            soundEnabled={config.soundEnabled}
            onToggleSound={() =>
              setConfig((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onSelectOption={handleSelectOption}
            onUseFiftyFifty={handleUseFiftyFifty}
            onToggleHint={handleToggleHint}
            onToggleFlag={handleToggleFlag}
            onJumpTo={jumpToQuestion}
            onNext={handleNext}
            onPrev={handlePrev}
            onFinish={finishSession}
          />
        )}

        {view === 'RESULTS' && (
          <ResultsView
            studentName={student.studentName}
            rollNo={student.rollNo}
            email={student.email}
            subjectTitle={activeMeta.lectureLabel}
            certificateId={certificateId}
            saveStatus={saveStatus}
            saveError={saveError}
            onRetrySave={() => void persistScore()}
            questions={activeDeck}
            attempts={attempts}
            flaggedIds={flaggedIds}
            score={score}
            bestStreak={bestStreak}
            elapsedSeconds={elapsedSeconds}
            onPlayAgain={() => startSession(activeDeck, activeMeta)}
            onRetryMissed={(missed) => startSession(missed, activeMeta)}
            onOpenStudy={() => setView('STUDY')}
          />
        )}

        {view === 'BANK' && (
          <QuestionBankView
            onBackToLobby={() => setView('LOBBY')}
            onStartQuiz={() => startSession()}
          />
        )}

        {view === 'STUDY' && (
          <StudyReferenceView
            onBackToLobby={() => setView('LOBBY')}
            onStartQuiz={() => startSession()}
          />
        )}

        {view === 'ADMIN' && (
          <AdminPanelView
            currentUser={currentUser}
            authReady={authReady}
            initialAuthError={redirectAuthError}
            onUserVerifiedRefresh={() => {
              setCurrentUser(auth.currentUser);
              setAuthVersion((v) => v + 1);
            }}
            onBackToLobby={() => setView('LOBBY')}
          />
        )}
      </div>

      <footer className="border-t border-slate-800 bg-carbon-950 text-slate-300 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-4 rounded-xs bmw-m-stripe shrink-0" aria-hidden="true" />
            <span>
              Quizera · Based on OOP Class 18 (GUI) &amp; Class 19 (JDBC) plus Custom Subject Quizzes
            </span>
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setView('CREATE')}
              className="hover:text-white cursor-pointer"
            >
              Make Your Own Quiz
            </button>
            <button
              type="button"
              onClick={() => setView('STUDY')}
              className="hover:text-white cursor-pointer"
            >
              Study Notes
            </button>
            <button
              type="button"
              onClick={() => setView('BANK')}
              className="hover:text-white cursor-pointer"
            >
              28-Question Bank
            </button>
            <button
              type="button"
              onClick={() => setView('ADMIN')}
              className="hover:text-racing-400 cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
