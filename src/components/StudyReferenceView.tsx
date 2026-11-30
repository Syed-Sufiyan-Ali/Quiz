import React from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  GUI_COMPARISON_HEADERS,
  GUI_COMPARISON_ROWS,
  SWING_COMPONENTS,
  JDBC_COMPONENTS,
  SQL_CATEGORIES,
  JDBC_EXEC_METHODS,
} from '../data/studyNotes';

interface StudyReferenceViewProps {
  onBackToLobby: () => void;
  onStartQuiz: () => void;
}

export const StudyReferenceView: React.FC<StudyReferenceViewProps> = ({
  onBackToLobby,
  onStartQuiz,
}) => {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Revision Tables · Class 18 &amp; Class 19 PDFs
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Quick Study Reference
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
            onClick={onStartQuiz}
            className="px-4 py-2 text-sm font-semibold text-white bg-racing-600 rounded-lg hover:bg-racing-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            Start Quiz
          </button>
        </div>
      </div>

      {/* Section 1: Class 18 Java GUI */}
      <section className="space-y-8">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            01. Java GUI Programming (Class 18)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Comparison of AWT, Swing, and JavaFX alongside common Swing components and event terms.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {GUI_COMPARISON_HEADERS.map((h) => (
                    <th key={h} className="px-5 py-3.5 font-semibold text-slate-900">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {GUI_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">{row.feature}</td>
                    {row.values.map((val, idx) => (
                      <td key={idx} className="px-5 py-3.5 text-slate-600">
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {SWING_COMPONENTS.map((comp) => (
            <div
              key={comp.name}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-1"
            >
              <code className="font-mono text-sm font-semibold text-racing-700">
                {comp.name}
              </code>
              <p className="text-xs text-slate-600 leading-relaxed">{comp.purpose}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Class 19 JDBC & SQL */}
      <section className="space-y-8 pt-6 border-t border-slate-200">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            02. JDBC &amp; SQL Execution (Class 19)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Core JDBC interfaces, SQL statement categories, and execution return types.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Core JDBC Components */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Five Core JDBC Components
            </h3>
            <ul className="divide-y divide-slate-100">
              {JDBC_COMPONENTS.map((item) => (
                <li key={item.name} className="py-3 first:pt-0 last:pb-0">
                  <code className="font-mono text-sm font-semibold text-racing-700">
                    {item.name}
                  </code>
                  <p className="text-sm text-slate-600 mt-0.5">{item.role}</p>
                </li>
              ))}
            </ul>
          </div>

          {/* Execution Methods */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              executeQuery() vs executeUpdate() vs execute()
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs">
                    <th className="py-2 pr-3 font-semibold">Method</th>
                    <th className="py-2 pr-3 font-semibold">Returns</th>
                    <th className="py-2 font-semibold">Common SQL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {JDBC_EXEC_METHODS.map((m) => (
                    <tr key={m.method}>
                      <td className="py-3 pr-3 font-mono font-semibold text-slate-900">
                        {m.method}
                      </td>
                      <td className="py-3 pr-3 font-mono text-racing-700">
                        {m.returnType}
                      </td>
                      <td className="py-3 text-slate-600">{m.commonUse}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SQL Categories Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-5 py-3.5 font-semibold text-slate-900">Category</th>
                  <th className="px-5 py-3.5 font-semibold text-slate-900">Full Form</th>
                  <th className="px-5 py-3.5 font-semibold text-slate-900">Purpose</th>
                  <th className="px-5 py-3.5 font-semibold text-slate-900">Examples</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SQL_CATEGORIES.map((cat) => (
                  <tr key={cat.code}>
                    <td className="px-5 py-3.5 font-mono font-semibold text-racing-700">
                      {cat.code}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{cat.full}</td>
                    <td className="px-5 py-3.5 text-slate-600">{cat.purpose}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                      {cat.examples}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
};
