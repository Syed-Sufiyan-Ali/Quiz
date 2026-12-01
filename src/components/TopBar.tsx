import React from 'react';
import { ShieldCheck } from 'lucide-react';

export type AppView =
  | 'LOBBY'
  | 'PREMADE'
  | 'CREATE'
  | 'SAVED'
  | 'PLAYING'
  | 'RESULTS'
  | 'BANK'
  | 'ADMIN';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  isAdminSignedIn: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  onNavigate,
  isAdminSignedIn,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-carbon-950/95 backdrop-blur border-b border-slate-800 text-white">
      <div className="bmw-m-stripe h-1 w-full" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('LOBBY')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-racing-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-racing-500 cursor-pointer flex items-center"
        >
          <span
            className="inline-block h-3.5 w-5 rounded-xs bmw-m-stripe mr-2.5 shrink-0"
            aria-hidden="true"
          />
          <span>Quizera</span>
        </button>

        {/* Zone 2: Clean single-line text nav links (max 5 concise labels) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => onNavigate('LOBBY')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'LOBBY'
                ? 'text-white border-racing-500'
                : 'text-slate-300 border-transparent hover:text-white'
            }`}
          >
            Quiz Setup
          </button>
          <button
            type="button"
            onClick={() => onNavigate('PREMADE')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'PREMADE'
                ? 'text-white border-racing-500'
                : 'text-slate-300 border-transparent hover:text-white'
            }`}
          >
            Premade Quizzes
          </button>
          <button
            type="button"
            onClick={() => onNavigate('CREATE')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'CREATE'
                ? 'text-white border-racing-500'
                : 'text-slate-300 border-transparent hover:text-white'
            }`}
          >
            Make Your Own
          </button>
          <button
            type="button"
            onClick={() => onNavigate('SAVED')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'SAVED'
                ? 'text-white border-racing-500'
                : 'text-slate-300 border-transparent hover:text-white'
            }`}
          >
            Saved Quizzes
          </button>
          <button
            type="button"
            onClick={() => onNavigate('BANK')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'BANK'
                ? 'text-white border-racing-500'
                : 'text-slate-300 border-transparent hover:text-white'
            }`}
          >
            Question Bank
          </button>
        </nav>

        {/* Zone 3: Upper-Right Corner Admin Panel Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('ADMIN')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-racing-500 bg-racing-600 text-white hover:bg-racing-500"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isAdminSignedIn ? 'Admin Panel' : 'Admin Login'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav row */}
      <div className="md:hidden border-t border-slate-800 px-3 py-2 flex items-center justify-center gap-4 text-xs font-medium bg-carbon-900 overflow-x-auto">
        <button
          type="button"
          onClick={() => onNavigate('LOBBY')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'LOBBY' ? 'text-racing-400 font-semibold' : 'text-slate-300'
          }`}
        >
          Setup
        </button>
        <button
          type="button"
          onClick={() => onNavigate('PREMADE')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'PREMADE' ? 'text-racing-400 font-semibold' : 'text-slate-300'
          }`}
        >
          Premade
        </button>
        <button
          type="button"
          onClick={() => onNavigate('CREATE')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'CREATE' ? 'text-racing-400 font-semibold' : 'text-slate-300'
          }`}
        >
          Make Quiz
        </button>
        <button
          type="button"
          onClick={() => onNavigate('SAVED')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'SAVED' ? 'text-racing-400 font-semibold' : 'text-slate-300'
          }`}
        >
          Saved
        </button>
        <button
          type="button"
          onClick={() => onNavigate('BANK')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'BANK' ? 'text-racing-400 font-semibold' : 'text-slate-300'
          }`}
        >
          Bank
        </button>
      </div>
    </header>
  );
};
