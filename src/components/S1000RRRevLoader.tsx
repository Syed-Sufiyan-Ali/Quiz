import React, { useEffect, useState } from 'react';

interface S1000RRRevLoaderProps {
  title?: string;
  subtitle?: string;
  variant?: 'fullscreen' | 'panel' | 'compact';
  onSkip?: () => void;
}

export const S1000RRRevLoader: React.FC<S1000RRRevLoaderProps> = ({
  title = 'Revving Up Quizera',
  subtitle = 'BMW S1000RR M Motorsport Launch',
  variant = 'panel',
  onSkip,
}) => {
  const [rpm, setRpm] = useState(4200);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - start) % 1350;
      const wave = Math.sin((elapsed / 1350) * Math.PI);
      const next = Math.round(6400 + wave * 7900);
      setRpm(next);
    }, 65);
    return () => window.clearInterval(timer);
  }, []);

  if (variant === 'compact') {
    return (
      <div className="bg-carbon-950 text-white border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden relative">
        <div className="bmw-m-stripe h-1 w-full absolute top-0 left-0" />
        <div className="flex items-center gap-5">
          <div className="w-40 shrink-0">
            <S1000RRSvg compact />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-display font-bold text-white">{title}</p>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>
        <div className="font-mono text-right shrink-0 tabular-nums">
          <span className="text-xs text-slate-400 block">TFT TACH</span>
          <span className="text-lg font-bold text-racing-500">
            {rpm.toLocaleString()} RPM
          </span>
        </div>
      </div>
    );
  }

  const content = (
    <div className="relative w-full max-w-2xl bg-carbon-950 text-white border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      <div className="bmw-m-stripe h-1.5 w-full" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Top Row: TFT RPM Tachometer & Title */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <span className="inline-flex h-2.5 w-6 rounded-xs bmw-m-stripe" />
              <span>S1000RR · Race Mode</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {title}
            </h2>
            <p className="text-sm text-slate-300">{subtitle}</p>
          </div>

          {/* Live TFT Redline Tachometer Dial */}
          <div className="shrink-0 bg-carbon-900 border border-slate-800 rounded-xl px-4 py-2.5 text-right">
            <div className="flex items-center justify-end gap-2">
              <svg viewBox="0 0 64 42" className="w-12 h-8" aria-hidden="true">
                <path
                  d="M 8 36 A 24 24 0 1 1 56 36"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 44 14 A 24 24 0 0 1 56 36"
                  fill="none"
                  stroke="#e10600"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <g transform="translate(32 34)">
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="-20"
                    stroke="#f8fafc"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="animate-tach-needle"
                  />
                  <circle cx="0" cy="0" r="3" fill="#e10600" />
                </g>
              </svg>
              <div className="tabular-nums">
                <span className="block font-mono text-lg font-bold text-racing-500 leading-none">
                  {rpm.toLocaleString()}
                </span>
                <span className="block font-mono text-[10px] text-slate-400 mt-0.5">
                  RPM / 14.5K
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center Stage: Smoking & Revving BMW S1000RR Illustration */}
        <div className="relative bg-gradient-to-b from-[#0f172a] to-[#070a10] border border-slate-800/80 rounded-xl pt-6 pb-4 px-4 overflow-hidden">
          <S1000RRSvg />
        </div>

        {/* Bottom M-Stripe Progress & Optional Skip */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full w-full bmw-m-stripe animate-shimmer-sweep" />
          </div>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              Skip Intro
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (variant === 'fullscreen') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 bg-carbon-950/90 backdrop-blur-sm flex items-center justify-center p-4"
      >
        {content}
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="flex justify-center py-4">
      {content}
    </div>
  );
};

const S1000RRSvg: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <svg
      viewBox="0 0 520 210"
      className={compact ? 'w-full h-auto' : 'w-full max-w-lg mx-auto h-auto'}
      aria-label="Smoking and revving BMW S1000RR motorcycle animation"
    >
      <defs>
        <radialGradient id="smokeGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#94a3b8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#475569" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="exhaustGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#e10600" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#e10600" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mRedFairing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f22c3d" />
          <stop offset="55%" stopColor="#e10600" />
          <stop offset="100%" stopColor="#990012" />
        </linearGradient>
      </defs>

      {/* Asphalt Road & Speed Lines */}
      <line x1="16" y1="184" x2="504" y2="184" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      <line
        x1="280"
        y1="191"
        x2="370"
        y2="191"
        stroke="#475569"
        strokeWidth="2"
        strokeLinecap="round"
        className="animate-track-dash-1"
      />
      <line
        x1="340"
        y1="196"
        x2="450"
        y2="196"
        stroke="#e10600"
        strokeWidth="2"
        strokeOpacity="0.65"
        strokeLinecap="round"
        className="animate-track-dash-2"
      />

      {/* Rear Tire Burnout Smoke Plumes */}
      <g>
        <circle cx="152" cy="170" r="24" fill="url(#smokeGrad)" className="animate-burnout-1" />
        <circle cx="144" cy="166" r="28" fill="url(#smokeGrad)" className="animate-burnout-2" />
        <circle cx="136" cy="174" r="22" fill="url(#smokeGrad)" className="animate-burnout-3" />
      </g>

      {/* Exhaust Pipe Smoke Clouds */}
      <g>
        <circle cx="192" cy="138" r="16" fill="url(#smokeGrad)" className="animate-smoke-plume-1" />
        <circle cx="186" cy="134" r="20" fill="url(#smokeGrad)" className="animate-smoke-plume-2" />
        <circle cx="178" cy="140" r="18" fill="url(#smokeGrad)" className="animate-smoke-plume-3" />
      </g>

      {/* Bike Chassis Group (vibrates on high-RPM throttle blips) */}
      <g className="animate-engine-rev">
        {/* Rear Wheel */}
        <g transform="translate(155 142)">
          <circle r="40" fill="#0f172a" stroke="#1e293b" strokeWidth="3" />
          <circle r="33" fill="none" stroke="#e10600" strokeWidth="2.5" strokeDasharray="36 14" />
          <g className="animate-wheel-spin">
            <line x1="-26" y1="0" x2="26" y2="0" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            <line x1="0" y1="-26" x2="0" y2="26" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            <line x1="-18" y1="-18" x2="18" y2="18" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="-18" y1="18" x2="18" y2="-18" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <circle r="13" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
          <circle r="5" fill="#e10600" />
        </g>

        {/* Front Wheel */}
        <g transform="translate(382 142)">
          <circle r="39" fill="#0f172a" stroke="#1e293b" strokeWidth="3" />
          <circle r="32" fill="none" stroke="#e10600" strokeWidth="2.5" strokeDasharray="36 14" />
          <g className="animate-wheel-spin">
            <line x1="-25" y1="0" x2="25" y2="0" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            <line x1="0" y1="-25" x2="0" y2="25" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            <line x1="-17" y1="-17" x2="17" y2="17" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="-17" y1="17" x2="17" y2="-17" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <circle r="15" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="5 3" />
          <circle r="5" fill="#e10600" />
        </g>

        {/* Rear Swingarm & Titanium Exhaust */}
        <path
          d="M 155 142 L 240 128 L 248 140 L 160 148 Z"
          fill="#334155"
          stroke="#475569"
          strokeWidth="1.5"
        />
        {/* Akrapovic-style Exhaust Canister + Heat Flame Pulse */}
        <ellipse cx="184" cy="136" rx="18" ry="8" fill="url(#exhaustGlow)" className="animate-exhaust-pulse" />
        <path
          d="M 192 132 L 246 148 L 242 156 L 188 142 Z"
          fill="#94a3b8"
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />
        <path d="M 188 133 L 196 134 L 193 142 L 185 140 Z" fill="#1e293b" />

        {/* Engine Belly Pan (Carbon Slate) */}
        <path
          d="M 225 130 L 320 148 L 352 128 L 315 104 L 240 108 Z"
          fill="#111827"
          stroke="#334155"
          strokeWidth="1.5"
        />

        {/* Inverted Gold Front Forks */}
        <line x1="342" y1="74" x2="382" y2="142" stroke="#eab308" strokeWidth="6" strokeLinecap="round" />
        <line x1="358" y1="100" x2="382" y2="142" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />

        {/* Sculpted S1000RR Tail Section (Racing Red + White) */}
        <path
          d="M 134 74 L 222 86 L 236 102 L 168 96 Z"
          fill="url(#mRedFairing)"
        />
        <path
          d="M 186 92 L 236 104 L 242 114 L 195 106 Z"
          fill="#0f172a"
        />

        {/* Fuel Tank & Side Fairing (Light White + Racing Red + BMW M Stripes) */}
        <path
          d="M 226 88 C 258 64, 308 62, 344 74 L 386 94 L 348 128 L 265 118 L 234 102 Z"
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />
        {/* Racing Red Upper Cowl & Nose */}
        <path
          d="M 294 68 L 346 74 L 402 96 L 378 112 L 316 98 Z"
          fill="url(#mRedFairing)"
        />
        {/* BMW M Motorsport Tri-Color Stripes on Fairing */}
        <polygon points="274,98 312,92 318,98 280,104" fill="#00a1e4" />
        <polygon points="280,104 318,98 324,104 286,110" fill="#1c69d4" />
        <polygon points="286,110 324,104 330,110 292,116" fill="#e10600" />

        {/* S1000RR Side Fairing Shark Gills */}
        <line x1="316" y1="108" x2="334" y2="104" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="318" y1="114" x2="336" y2="110" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />

        {/* M Aero Winglet */}
        <path d="M 358 104 L 380 100 L 372 110 Z" fill="#0f172a" stroke="#e10600" strokeWidth="1" />

        {/* Tinted Bubble Windscreen */}
        <path
          d="M 326 68 C 344 48, 368 48, 386 68 L 366 78 Z"
          fill="#1e293b"
          fillOpacity="0.88"
          stroke="#475569"
          strokeWidth="1.5"
        />

        {/* Aggressive LED Headlight & Beam */}
        <polygon points="392,92 406,96 396,102" fill="#f8fafc" />
        <polygon points="406,96 472,82 472,114" fill="#e2e8f0" fillOpacity="0.14" />

        {/* Rider Seat */}
        <path d="M 206 86 Q 232 94 256 84 L 244 96 L 204 94 Z" fill="#0f172a" />

        {/* BMW Roundel Emblem on Fairing */}
        <circle cx="292" cy="84" r="7" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
        <path d="M 292 84 L 292 78 A 6 6 0 0 1 298 84 Z" fill="#00a1e4" />
        <path d="M 292 84 L 292 90 A 6 6 0 0 1 286 84 Z" fill="#00a1e4" />
      </g>
    </svg>
  );
};
