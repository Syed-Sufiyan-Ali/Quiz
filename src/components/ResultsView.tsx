import React, { useState } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  BookOpen,
  RefreshCw,
  Flag,
  Bookmark,
  CheckCircle,
} from 'lucide-react';
import { QuizQuestion, LectureSource, QuestionCategory } from '../data/quizQuestions';
import { QuestionAttempt } from './QuizStage';
import { CertificateCard } from './CertificateCard';

interface ResultsViewProps {
  studentName: string;
  rollNo: string;
  email: string;
  subjectTitle: string;
  certificateId: string;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  saveError: string | null;
  onRetrySave: () => void;
  canSaveQuizDeck?: boolean;
  quizDeckSavedId?: string | null;
  onSaveQuizDeck?: () => Promise<void>;
  questions: QuizQuestion[];
  attempts: Record<number, QuestionAttempt>;
  flaggedIds: Set<number>;
  score: number;
  bestStreak: number;
  elapsedSeconds: number;
  onPlayAgain: () => void;
  onRetryMissed: (missedQuestions: QuizQuestion[]) => void;
  onOpenPremade: () => void;
}

type ReviewFilter = 'ALL' | 'MISSED' | 'FLAGGED';

export const ResultsView: React.FC<ResultsViewProps> = ({
  studentName,
  rollNo,
  email,
  subjectTitle,
  certificateId,
  saveStatus,
  saveError,
  onRetrySave,
  canSaveQuizDeck = false,
  quizDeckSavedId = null,
  onSaveQuizDeck,
  questions,
  attempts,
  flaggedIds,
  score,
  bestStreak,
  elapsedSeconds,
  onPlayAgain,
  onRetryMissed,
  onOpenPremade,
}) => {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('ALL');
  const [savingDeck, setSavingDeck] = useState(false);

  const correctCount = questions.filter(
    (q) => attempts[q.id]?.selectedIndex === q.correctIndex
  ).length;
  const accuracy =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const missedQuestions = questions.filter(
    (q) => attempts[q.id]?.selectedIndex !== q.correctIndex
  );

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${String(rem).padStart(2, '0')}s`;
  };

  const uniqueLectures = Array.from(new Set(questions.map((q) => q.lecture)));
  const lectureStats: { label: LectureSource; total: number; correct: number }[] =
    uniqueLectures
      .map((lec) => {
        const subset = questions.filter((q) => q.lecture === lec);
        const right = subset.filter(
          (q) => attempts[q.id]?.selectedIndex === q.correctIndex
        ).length;
        return { label: lec, total: subset.length, correct: right };
      })
      .filter((item) => item.total > 0);

  const categoryStats: { label: QuestionCategory; total: number; correct: number }[] = (
    ['Conceptual', 'Critical Thinking', 'Theory', 'Scenario-Based'] as QuestionCategory[]
  )
    .map((cat) => {
      const subset = questions.filter((q) => q.category === cat);
      const right = subset.filter(
        (q) => attempts[q.id]?.selectedIndex === q.correctIndex
      ).length;
      return { label: cat, total: subset.length, correct: right };
    })
    .filter((item) => item.total > 0);

  const visibleReviewQuestions = questions.filter((q) => {
    if (reviewFilter === 'MISSED') {
      return attempts[q.id]?.selectedIndex !== q.correctIndex;
    }
    if (reviewFilter === 'FLAGGED') {
      return flaggedIds.has(q.id);
    }
    return true;
  });

  const performanceMessage =
    accuracy >= 85
      ? 'Strong mastery across this subject’s core concepts and scenarios.'
      : accuracy >= 65
        ? 'Solid foundation—review the missed explanations below to close gaps.'
        : 'Good practice run—review the explanations below and retry your missed questions.';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Top Score Summary Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="supra-trd-stripe h-1.5 w-full" aria-hidden="true" />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="space-y-2.5 max-w-2xl">
          <p className="text-sm font-medium text-slate-500">
            Student: <span className="font-semibold text-slate-800">{studentName}</span> · Roll No:{' '}
            <span className="font-mono font-semibold text-slate-800">{rollNo}</span> ·{' '}
            <span className="text-slate-700">{email}</span> · {questions.length} Questions Evaluated
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            {accuracy}% Accuracy ({correctCount}/{questions.length} Correct)
          </h1>
          <p className="text-base text-slate-600">{performanceMessage}</p>

          <div className="pt-1 text-xs font-medium">
            {saveStatus === 'saving' && (
              <span className="text-slate-500">Recording score to scoreboard...</span>
            )}
            {saveStatus === 'saved' && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Score saved to Quizera Admin records for {studentName} ({rollNo})
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="inline-flex items-center gap-2 text-red-700">
                <span>{saveError ?? 'Could not save score.'}</span>
                <button
                  type="button"
                  onClick={onRetrySave}
                  className="underline font-semibold cursor-pointer"
                >
                  Retry Save
                </button>
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 sm:gap-8 border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8 shrink-0">
          <div>
            <span className="text-xs font-medium text-slate-500 block">Final Score</span>
            <span className="font-mono text-2xl font-bold text-racing-600 tabular-nums">
              {score}
            </span>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500 block">Best Streak</span>
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {bestStreak}x
            </span>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500 block">Duration</span>
            <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {formatTime(elapsedSeconds)}
            </span>
          </div>
        </div>
        </div>
      </section>

      {/* Quizera Certificate of Achievement */}
      <CertificateCard
        studentName={studentName}
        rollNo={rollNo}
        email={email}
        subjectTitle={subjectTitle}
        accuracy={accuracy}
        score={score}
        correctCount={correctCount}
        totalQuestions={questions.length}
        certificateId={certificateId}
        autoSendOnMount={true}
      />

      {/* Diagnostic Breakdown by Topic & Question Type */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Breakdown by Topic
          </h2>
          <div className="space-y-4">
            {lectureStats.map((stat) => {
              const pct = Math.round((stat.correct / stat.total) * 100);
              return (
                <div key={stat.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{stat.label}</span>
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      {stat.correct}/{stat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-racing-600 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Breakdown by Question Type
          </h2>
          <div className="space-y-4">
            {categoryStats.map((stat) => {
              const pct = Math.round((stat.correct / stat.total) * 100);
              return (
                <div key={stat.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{stat.label}</span>
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      {stat.correct}/{stat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-boost-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onPlayAgain}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-racing-600 rounded-xl hover:bg-racing-700 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Play Again</span>
        </button>

        {missedQuestions.length > 0 && (
          <button
            type="button"
            onClick={() => onRetryMissed(missedQuestions)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Missed ({missedQuestions.length})</span>
          </button>
        )}

        {canSaveQuizDeck && onSaveQuizDeck && (
          <button
            type="button"
            disabled={savingDeck || Boolean(quizDeckSavedId)}
            onClick={() => {
              setSavingDeck(true);
              void onSaveQuizDeck().finally(() => setSavingDeck(false));
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-carbon-950 hover:bg-boost-600 rounded-xl disabled:opacity-70 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            {quizDeckSavedId ? (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>Saved to Saved Quizzes</span>
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4 text-boost-400" />
                <span>{savingDeck ? 'Saving Quiz...' : 'Save This Quiz'}</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenPremade}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-4 h-4 text-slate-500" />
          <span>Browse Premade Quizzes</span>
        </button>
      </div>

      {/* Detailed Question-by-Question Review */}
      <section className="space-y-5 pt-4 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Answer Review &amp; Explanations
          </h2>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setReviewFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                reviewFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({questions.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('MISSED')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                reviewFilter === 'MISSED'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Missed ({missedQuestions.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('FLAGGED')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                reviewFilter === 'FLAGGED'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Flagged ({flaggedIds.size})
            </button>
          </div>
        </div>

        {visibleReviewQuestions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleReviewQuestions.map((q, idx) => {
              const a = attempts[q.id];
              const gotRight = a?.selectedIndex === q.correctIndex;
              const flagged = flaggedIds.has(q.id);

              return (
                <article
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">
                        Q{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-racing-700">{q.lecture}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.slideRef}</span>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-semibold">
                      {flagged && (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <Flag className="w-3.5 h-3.5" />
                          Flagged
                        </span>
                      )}
                      {gotRight ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700">
                          <XCircle className="w-4 h-4" />
                          {a?.selectedIndex === null || a === undefined
                            ? a?.timedOut
                              ? 'Timed Out'
                              : 'Skipped'
                            : 'Incorrect'}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                    {q.question}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5">
                      <span className="text-xs font-semibold text-emerald-800 block mb-1">
                        Correct Answer
                      </span>
                      <span className="text-emerald-950 font-medium">
                        {q.options[q.correctIndex]}
                      </span>
                    </div>

                    {!gotRight && (
                      <div className="bg-red-50/70 border border-red-200 rounded-xl p-3.5">
                        <span className="text-xs font-semibold text-red-800 block mb-1">
                          Your Answer
                        </span>
                        <span className="text-red-950 font-medium">
                          {a?.selectedIndex !== null && a?.selectedIndex !== undefined
                            ? q.options[a.selectedIndex]
                            : a?.timedOut
                              ? 'No answer submitted before timer expired'
                              : 'Question skipped'}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed pt-1">
                    {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};
