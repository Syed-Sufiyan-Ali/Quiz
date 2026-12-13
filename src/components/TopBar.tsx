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

const NAV_ITEMS: { view: AppView; label: string; mobileLabel: string }[] = [
  { view: 'LOBBY', label: 'Quiz Setup', mobileLabel: 'Setup' },
  { view: 'PREMADE', label: 'Premade Quizzes', mobileLabel: 'Premade' },
  { view: 'CREATE', label: 'Make Your Own', mobileLabel: 'Make Quiz' },
  { view: 'SAVED', label: 'Saved Quizzes', mobileLabel: 'Saved' },
  { view: 'BANK', label: 'Question Bank', mobileLabel: 'Bank' },
];

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  onNavigate,
  isAdminSignedIn,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-carbon-950/95 backdrop-blur-md border-b border-slate-800/90 text-white header-rail-glow overflow-x-clip">
      <div
        className="supra-trd-stripe header-stripe-track h-1 w-full"
        aria-hidden="true"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('LOBBY')}
          className="brand-lockup font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-boost-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-racing-500 cursor-pointer flex items-center"
        >
          <span
            className="brand-trd-emblem inline-block h-3.5 w-5 rounded-xs supra-trd-stripe mr-2.5 shrink-0"
            aria-hidden="true"
          />
          <span>Quizera</span>
        </button>

        {/* Zone 2: Clean single-line text nav links (5 concise labels) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                data-active={isActive ? 'true' : 'false'}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.view)}
                className={`nav-link-dynamic whitespace-nowrap shrink-0 py-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-racing-500 ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Upper-Right Corner Admin Panel Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('ADMIN')}
            className="admin-cta-dynamic group inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-racing-500 bg-racing-600 text-white hover:bg-racing-500"
          >
            <ShieldCheck className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
            <span>{isAdminSignedIn ? 'Admin Panel' : 'Admin Login'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav row */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-800/80 px-3 py-2 flex items-center justify-center gap-4 text-xs font-medium bg-carbon-900/95 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = currentView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              data-active={isActive ? 'true' : 'false'}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate(item.view)}
              className={`nav-link-dynamic whitespace-nowrap shrink-0 py-0.5 cursor-pointer ${
                isActive ? 'text-white font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.mobileLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
