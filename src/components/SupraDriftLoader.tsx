import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { PixelMiniSupraDrift } from './PixelMiniSupraDrift';

interface SupraDriftLoaderProps {
  title?: string;
  subtitle?: string;
  variant?: 'fullscreen' | 'panel' | 'compact';
  onSkip?: () => void;
}

export const SupraDriftLoader: React.FC<SupraDriftLoaderProps> = ({
  title = 'Spooling Up Quizera',
  subtitle = 'Toyota Supra MK4 · Pixel Drift Launch',
  variant = 'panel',
  onSkip,
}) => {
  const [rpm, setRpm] = useState(4800);
  const [boostPsi, setBoostPsi] = useState(16.4);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - start) % 1200;
      const wave = Math.sin((elapsed / 1200) * Math.PI);
      setRpm(Math.round(4600 + wave * 4200));
      setBoostPsi(Number((9.2 + wave * 15.6).toFixed(1)));
    }, 65);
    return () => window.clearInterval(timer);
  }, []);

  if (variant === 'compact') {
    return (
      <div className="bg-carbon-950 text-white border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-5 overflow-hidden relative">
        <div className="supra-trd-stripe h-1 w-full absolute top-0 left-0" />
        <div className="flex items-center gap-4">
          <div className="w-32 shrink-0">
            <PixelMiniSupraDrift compact boosted />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-display font-bold text-white">{title}</p>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>
        <div className="font-mono text-right shrink-0 tabular-nums space-y-0.5">
          <span className="text-xs text-boost-400 block">
            +{boostPsi.toFixed(1)} PSI
          </span>
          <span className="text-lg font-bold text-racing-400">
            {rpm.toLocaleString()} RPM
          </span>
        </div>
      </div>
    );
  }

  const content = (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 24 }}
      className="relative w-full max-w-lg bg-carbon-950 text-white border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
    >
      <div className="supra-trd-stripe h-1.5 w-full" />

      <div className="p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <span className="inline-flex h-2.5 w-5 rounded-xs supra-trd-stripe" />
              <span>Supra MK4 · Pixel Drift</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">{subtitle}</p>
          </div>

          <div className="shrink-0 bg-carbon-900 border border-slate-800 rounded-xl px-3.5 py-2 text-right tabular-nums">
            <span className="block font-mono text-base font-bold text-racing-400 leading-none">
              {rpm.toLocaleString()} RPM
            </span>
            <span className="block font-mono text-[10px] text-boost-400 mt-1">
              +{boostPsi.toFixed(1)} PSI BOOST
            </span>
          </div>
        </div>

        {/* Mini Rotating Top-Down Pixel Drift Supra */}
        <div className="flex justify-center bg-[#060910] border border-slate-800/90 rounded-xl p-4">
          <div className="w-60">
            <PixelMiniSupraDrift boosted />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full w-full supra-trd-stripe animate-shimmer-sweep" />
          </div>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="px-4 py-1.5 text-xs font-semibold text-slate-200 hover:text-white bg-slate-800/90 hover:bg-slate-700 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              Skip Intro
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );

  if (variant === 'fullscreen') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 bg-carbon-950/92 backdrop-blur-md flex items-center justify-center p-4"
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
