import React, { useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Lightbulb,
  Scissors,
  Flag,
  ChevronLeft,
  ChevronRight,
  Clock,
  Volume2,
  VolumeX,
  AlertTriangle,
} from 'lucide-react';
import { QuizQuestion } from '../data/quizQuestions';

export interface QuestionAttempt {
  selectedIndex: number | null; // null if timed out or skipped
  timedOut?: boolean;
  usedHint?: boolean;
  eliminatedIndices?: number[];
  pointsEarned: number;
}

interface QuizStageProps {
  studentName: string;
  rollNo: string;
  questions: QuizQuestion[];
  currentIndex: number;
  attempts: Record<number, QuestionAttempt>;
  flaggedIds: Set<number>;
  score: number;
  streak: number;
  lifelinesLeft: number;
  timedMode: boolean;
  timeLeft: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectOption: (optionIndex: number) => void;
  onUseFiftyFifty: () => void;
  onToggleHint: () => void;
  onToggleFlag: (questionId: number) => void;
  onJumpTo: (index: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onFinish: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuizStage: React.FC<QuizStageProps> = ({
  studentName,
  rollNo,
  questions,
  currentIndex,
  attempts,
  flaggedIds,
  score,
  streak,
  lifelinesLeft,
  timedMode,
  timeLeft,
  soundEnabled,
  onToggleSound,
  onSelectOption,
  onUseFiftyFifty,
  onToggleHint,
  onToggleFlag,
  onJumpTo,
  onNext,
  onPrev,
  onFinish,
}) => {
  const question = questions[currentIndex];
  const attempt = attempts[question.id];
  const isResolved =
    attempt !== undefined &&
    (attempt.selectedIndex !== null || Boolean(attempt.timedOut));
  const isFlagged = flaggedIds.has(question.id);
  const eliminated = attempt?.eliminatedIndices ?? [];
  const answeredCount = Object.values(attempts).filter(
    (a) => a.selectedIndex !== null || a.timedOut
  ).length;
  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toLowerCase();
      if (!isResolved) {
        const keyMap: Record<string, number> = {
          '1': 0,
          a: 0,
          '2': 1,
          b: 1,
          '3': 2,
          c: 2,
          '4': 3,
          d: 3,
        };
        if (key in keyMap) {
          const idx = keyMap[key];
          if (!eliminated.includes(idx)) {
            e.preventDefault();
            onSelectOption(idx);
          }
        }
      } else if (key === 'enter' || key === 'arrowright') {
        e.preventDefault();
        if (currentIndex === questions.length - 1) {
          onFinish();
        } else {
          onNext();
        }
      }
      if (key === 'arrowleft' && currentIndex > 0) {
        e.preventDefault();
        onPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isResolved,
    eliminated,
    currentIndex,
    questions.length,
    onSelectOption,
    onNext,
    onPrev,
    onFinish,
  ]);

  const isCorrect =
    isResolved && attempt.selectedIndex === question.correctIndex;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
      {/* Toyota Supra MK4 Digital Cockpit HUD Strip */}
      <div className="bg-carbon-950 text-white border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="supra-trd-stripe h-1 w-full" aria-hidden="true" />
        <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 sm:gap-6">
            <div className="pr-3 border-r border-slate-800">
              <span className="text-xs font-medium text-slate-400 block">Driver</span>
              <span className="text-sm font-semibold text-white">
                {studentName}{' '}
                <span className="font-mono text-xs text-slate-400">· {rollNo}</span>
              </span>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-400 block">Lap / Progress</span>
              <span className="font-mono text-sm font-bold text-white tabular-nums">
                {String(currentIndex + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
              </span>
            </div>

            <div className="hidden sm:block w-36 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full supra-trd-stripe transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div>
              <span className="text-xs font-medium text-slate-400 block">Score</span>
              <span className="font-mono text-sm font-bold text-racing-400 tabular-nums">
                {score} pts
              </span>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-400 block">Boost Streak</span>
              <span className="font-mono text-sm font-bold text-boost-400 tabular-nums">
                {streak}x
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {timedMode && !isResolved && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs font-semibold tabular-nums ${
                  timeLeft <= 10
                    ? 'bg-racing-950 border-racing-500 text-racing-200'
                    : 'bg-carbon-900 border-slate-700 text-slate-100'
                }`}
              >
                {timeLeft <= 10 ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-racing-400" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-boost-400" />
                )}
                <span>
                  {timeLeft}s {timeLeft <= 10 ? '· LOW TIME' : ''}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-carbon-900 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-boost-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Audio On' : 'Muted'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Balanced 2-Zone Active Play Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Primary Question Stage */}
        <section
          key={question.id}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-6 animate-pop-in"
        >
          {/* Unboxed Question Metadata & Action Tools */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500">
              <span className="font-semibold text-racing-700">{question.lecture}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{question.category}</span>
              <span aria-hidden="true">·</span>
              <span>{question.slideRef}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isResolved || lifelinesLeft <= 0 || eliminated.length > 0}
                onClick={onUseFiftyFifty}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>50/50 ({lifelinesLeft} left)</span>
              </button>

              <button
                type="button"
                disabled={isResolved || Boolean(attempt?.usedHint)}
                onClick={onToggleHint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                <span>Hint</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFlag(question.id)}
                aria-pressed={isFlagged}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  isFlagged
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
              </button>
            </div>
          </div>

          {/* Question Prompt */}
          <div className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
              {question.question}
            </h2>

            {question.codeSnippet && (
              <div className="bg-slate-900 text-slate-100 rounded-xl p-4 overflow-x-auto border border-slate-800">
                <div className="flex items-center justify-between text-xs text-slate-400 pb-2 mb-2 border-b border-slate-800 font-mono">
                  <span>{question.codeSnippet.language === 'java' ? 'Java Snippet' : 'SQL Snippet'}</span>
                </div>
                <pre className="font-mono text-xs sm:text-sm leading-relaxed">
                  <code>{question.codeSnippet.code}</code>
                </pre>
              </div>
            )}
          </div>

          {/* 4 MCQ Option Buttons */}
          <div className="space-y-3" role="radiogroup" aria-label="Answer choices">
            {question.options.map((optionText, idx) => {
              const isEliminated = eliminated.includes(idx);
              const isSelected = attempt?.selectedIndex === idx;
              const isOptionCorrect = idx === question.correctIndex;

              let buttonStyle =
                'bg-white border-slate-200 text-slate-800 hover:border-racing-400 hover:bg-racing-50/40 hover:-translate-y-0.5';
              let letterStyle = 'bg-slate-100 text-slate-700 border-slate-200';
              let statusLabel: string | null = null;

              if (isEliminated && !isResolved) {
                buttonStyle =
                  'bg-slate-50 border-slate-100 text-slate-400 opacity-50 cursor-not-allowed line-through';
                letterStyle = 'bg-slate-100 text-slate-400 border-slate-200';
              } else if (isResolved) {
                if (isOptionCorrect) {
                  buttonStyle = `bg-emerald-50 border-emerald-400 text-emerald-950 ${
                    isSelected ? 'animate-correct-pulse' : ''
                  }`;
                  letterStyle = 'bg-emerald-600 text-white border-emerald-600';
                  statusLabel = isSelected ? 'Your Choice · Correct' : 'Correct Answer';
                } else if (isSelected && !isOptionCorrect) {
                  buttonStyle =
                    'bg-red-50 border-red-300 text-red-950 animate-wrong-shake';
                  letterStyle = 'bg-red-600 text-white border-red-600';
                  statusLabel = 'Your Choice · Incorrect';
                } else {
                  buttonStyle = 'bg-slate-50/70 border-slate-200 text-slate-500';
                  letterStyle = 'bg-slate-100 text-slate-400 border-slate-200';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isResolved || isEliminated}
                  onClick={() => onSelectOption(idx)}
                  className={`w-full text-left p-4 rounded-xl border transition-all duration-150 flex items-start gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-racing-600 ${
                    !isResolved && !isEliminated ? 'cursor-pointer' : 'cursor-default'
                  } ${buttonStyle}`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg border font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${letterStyle}`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>

                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-sm sm:text-base font-medium leading-relaxed">
                      {optionText}
                    </p>
                    {statusLabel && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold pt-0.5">
                        {isOptionCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                        )}
                        <span
                          className={
                            isOptionCorrect ? 'text-emerald-800' : 'text-red-800'
                          }
                        >
                          {statusLabel}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Navigation Bar */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 gap-4">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={onPrev}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="text-xs text-slate-500 hidden sm:block">
              {answeredCount} of {questions.length} answered
            </div>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-racing-600 rounded-lg hover:bg-racing-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{isResolved ? 'Next Question' : 'Skip for Now'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onFinish}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>View Final Score</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* Right Side Rail: Explanation + Question Map */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Concept Feedback / Hint Panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            {!isResolved ? (
              <>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Concept Guidance
                </h3>
                {attempt?.usedHint ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                      <Lightbulb className="w-4 h-4" />
                      <span>Hint Unlocked</span>
                    </div>
                    <p className="text-sm text-amber-950 leading-relaxed">
                      {question.hint}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Select an answer choice on the left (or press keys{' '}
                    <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                      A–D
                    </code>{' '}
                    /{' '}
                    <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                      1–4
                    </code>
                    ) to lock your response and view the detailed explanation.
                  </p>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {attempt.timedOut ? (
                      <>
                        <AlertTriangle className="w-5 h-5 text-amber-600" />
                        <span className="font-display font-bold text-amber-900">
                          Time Expired
                        </span>
                      </>
                    ) : isCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        <span className="font-display font-bold text-emerald-900">
                          Correct Answer
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-red-600" />
                        <span className="font-display font-bold text-red-900">
                          Incorrect Choice
                        </span>
                      </>
                    )}
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    +{attempt.pointsEarned} pts
                  </span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {question.explanation}
                </p>

                <p className="text-xs font-medium text-slate-500 pt-1">
                  Topic: {question.lecture} · {question.slideRef}
                </p>
              </div>
            )}
          </div>

          {/* Compact Question Grid Navigator */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Question Navigator
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {answeredCount}/{questions.length} done
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {questions.map((q, idx) => {
                const a = attempts[q.id];
                const resolved = a !== undefined && (a.selectedIndex !== null || a.timedOut);
                const right = resolved && a.selectedIndex === q.correctIndex;
                const isCurrent = idx === currentIndex;
                const flagged = flaggedIds.has(q.id);

                let tileStyle =
                  'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100';
                if (resolved && right) {
                  tileStyle = 'bg-emerald-50 border-emerald-300 text-emerald-800';
                } else if (resolved && !right) {
                  tileStyle = 'bg-red-50 border-red-300 text-red-800';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onJumpTo(idx)}
                    aria-label={`Question ${idx + 1}${flagged ? ' (flagged)' : ''}`}
                    className={`relative h-9 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer ${tileStyle} ${
                      isCurrent ? 'ring-2 ring-racing-600 ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span
                        className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-500 rounded-full border border-white"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
              <span>Green: Correct</span>
              <span>·</span>
              <span>Red: Missed</span>
              <span>·</span>
              <span>Amber dot: Flagged</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
};
