import React, { useState, useMemo } from 'react';
import { Eye, EyeOff, Search, ArrowLeft } from 'lucide-react';
import {
  PREMADE_QUIZ_PACKS,
  ALL_PREMADE_QUESTIONS,
} from '../data/premadeQuizzes';
import { CategoryFilter } from './LobbyView';

interface QuestionBankViewProps {
  onBackToLobby: () => void;
  onOpenPremade: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  onBackToLobby,
  onOpenPremade,
}) => {
  const [packFilter, setPackFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return ALL_PREMADE_QUESTIONS.filter((q) => {
      const matchPack = packFilter === 'ALL' || q.packId === packFilter;
      const matchCategory = categoryFilter === 'ALL' || q.category === categoryFilter;
      const matchSearch =
        qLower === '' ||
        q.question.toLowerCase().includes(qLower) ||
        q.explanation.toLowerCase().includes(qLower) ||
        q.packTitle.toLowerCase().includes(qLower) ||
        q.options.some((opt) => opt.toLowerCase().includes(qLower));
      return matchPack && matchCategory && matchSearch;
    });
  }, [packFilter, categoryFilter, searchQuery]);

  const makeKey = (packId: string, qId: number) => `${packId}-${qId}`;

  const toggleReveal = (key: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const revealAll = () => {
    setRevealedIds(new Set(filtered.map((q) => makeKey(q.packId, q.id))));
  };

  const hideAll = () => {
    setRevealedIds(new Set());
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Complete Archive · {ALL_PREMADE_QUESTIONS.length} Premade MCQs Across{' '}
            {PREMADE_QUIZ_PACKS.length} Subjects
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Question Bank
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
            onClick={onOpenPremade}
            className="px-4 py-2 text-sm font-semibold text-white bg-racing-600 rounded-lg hover:bg-racing-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            Browse Premade Quizzes
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by subject pack"
            value={packFilter}
            onChange={(e) => setPackFilter(e.target.value)}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium bg-slate-100 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-racing-500 cursor-pointer"
          >
            <option value="ALL">All Premade Subjects ({ALL_PREMADE_QUESTIONS.length})</option>
            {PREMADE_QUIZ_PACKS.map((pack) => (
              <option key={pack.id} value={pack.id}>
                {pack.title} ({pack.questions.length})
              </option>
            ))}
          </select>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              ['ALL', 'Conceptual', 'Critical Thinking', 'Theory', 'Scenario-Based'] as CategoryFilter[]
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'ALL' ? 'All Types' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions or explanations..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-racing-500"
            />
          </div>
          <button
            type="button"
            onClick={
              revealedIds.size === filtered.length && filtered.length > 0
                ? hideAll
                : revealAll
            }
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            {revealedIds.size === filtered.length && filtered.length > 0
              ? 'Hide All Answers'
              : 'Reveal All Answers'}
          </button>
        </div>
      </div>

      {/* Question List */}
      <div className="space-y-4">
        {filtered.map((q, idx) => {
          const itemKey = makeKey(q.packId, q.id);
          const isShown = revealedIds.has(itemKey);
          return (
            <article
              key={itemKey}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-800">
                    Q{String(idx + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-racing-700">{q.packTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{q.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{q.slideRef}</span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleReveal(itemKey)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isShown ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide Answer</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Show Answer</span>
                    </>
                  )}
                </button>
              </div>

              <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                {q.question}
              </h3>

              {q.codeSnippet && (
                <pre className="bg-slate-900 text-slate-100 font-mono text-xs sm:text-sm p-4 rounded-xl overflow-x-auto">
                  <code>{q.codeSnippet.code}</code>
                </pre>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                {q.options.map((opt, optIdx) => {
                  const isCorrect = isShown && optIdx === q.correctIndex;
                  return (
                    <div
                      key={optIdx}
                      className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                        isCorrect
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-medium'
                          : 'bg-slate-50/70 border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="font-mono text-xs font-bold shrink-0 mt-0.5">
                        {OPTION_LETTERS[optIdx]}.
                      </span>
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>

              {isShown && (
                <div className="pt-2 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
                  <strong className="text-slate-900">Explanation: </strong>
                  {q.explanation}
                </div>
              )}
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            No questions matched your current search or filter criteria.
          </div>
        )}
      </div>
    </main>
  );
};
