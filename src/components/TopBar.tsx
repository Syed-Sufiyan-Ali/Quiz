import React from 'react';
import { ShieldCheck } from 'lucide-react';

export type AppView = 'LOBBY' | 'CREATE' | 'PLAYING' | 'RESULTS' | 'BANK' | 'STUDY' | 'ADMIN';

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
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('LOBBY')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-600 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 cursor-pointer"
        >
          Quizera
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => onNavigate('LOBBY')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'LOBBY'
                ? 'text-slate-900 border-blue-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Quiz Setup
          </button>
          <button
            type="button"
            onClick={() => onNavigate('CREATE')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'CREATE'
                ? 'text-slate-900 border-blue-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Make Your Own Quiz
          </button>
          <button
            type="button"
            onClick={() => onNavigate('BANK')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'BANK'
                ? 'text-slate-900 border-blue-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Question Bank
          </button>
          <button
            type="button"
            onClick={() => onNavigate('STUDY')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
              currentView === 'STUDY'
                ? 'text-slate-900 border-blue-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Study Notes
          </button>
          {currentView === 'RESULTS' && (
            <button
              type="button"
              onClick={() => onNavigate('RESULTS')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 text-slate-900 border-blue-600"
            >
              Score Report
            </button>
          )}
        </nav>

        {/* Zone 3: Upper-Right Corner Admin Panel Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('ADMIN')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 bg-slate-900 text-white hover:bg-slate-800"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isAdminSignedIn ? 'Admin Panel' : 'Admin Login'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav row */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-center gap-5 text-xs font-medium bg-slate-50">
        <button
          type="button"
          onClick={() => onNavigate('LOBBY')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'LOBBY' ? 'text-blue-600 font-semibold' : 'text-slate-600'
          }`}
        >
          Quiz Setup
        </button>
        <button
          type="button"
          onClick={() => onNavigate('CREATE')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'CREATE' ? 'text-blue-600 font-semibold' : 'text-slate-600'
          }`}
        >
          Make Your Own Quiz
        </button>
        <button
          type="button"
          onClick={() => onNavigate('BANK')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'BANK' ? 'text-blue-600 font-semibold' : 'text-slate-600'
          }`}
        >
          Question Bank
        </button>
        <button
          type="button"
          onClick={() => onNavigate('STUDY')}
          className={`whitespace-nowrap shrink-0 cursor-pointer ${
            currentView === 'STUDY' ? 'text-blue-600 font-semibold' : 'text-slate-600'
          }`}
        >
          Study Notes
        </button>
      </div>
    </header>
  );
};
