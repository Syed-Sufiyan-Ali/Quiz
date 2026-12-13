import React, { useEffect, useRef } from 'react';

interface PixelMiniSupraDriftProps {
  boosted?: boolean;
  compact?: boolean;
  onBoostClick?: () => void;
  className?: string;
}

interface SkidPoint {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  alpha: number;
}

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  tone: string;
}

const LOGICAL_W = 168;
const LOGICAL_H = 132;
const SMOKE_TONES = ['#e2e8f0', '#cbd5e1', '#94a3b8', '#f1f5f9'];

export const PixelMiniSupraDrift: React.FC<PixelMiniSupraDriftProps> = ({
  boosted = false,
  compact = false,
  onBoostClick,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boostedRef = useRef(boosted);

  useEffect(() => {
    boostedRef.current = boosted;
  }, [boosted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let t = 0.7;
    let frameCount = 0;

    const skids: SkidPoint[] = [];
    const smoke: SmokeParticle[] = [];

    const cx = LOGICAL_W / 2;
    const cy = LOGICAL_H / 2 + 2;
    const radiusX = 43;
    const radiusY = 30;

    const getCarPose = (angle: number, isBoosted: boolean) => {
      // Slight oval drift donut so the mini Supra smoothly sweeps & rotates 360°
      const x = cx + Math.cos(angle) * radiusX;
      const y = cy + Math.sin(angle) * radiusY;
      const dx = -Math.sin(angle) * radiusX;
      const dy = Math.cos(angle) * radiusY;
      const velocityAngle = Math.atan2(dy, dx);
      // Point the Supra nose inward toward the apex at a classic Pixel Drift slip angle
      const slipAngle = isBoosted ? 0.86 : 0.68;
      const heading = velocityAngle + slipAngle;
      return { x, y, heading, velocityAngle };
    };

    // Pre-seed an initial curved drift arc so it already looks alive on frame 1
    for (let i = 45; i >= 1; i--) {
      const prevAngle = t - i * 0.042;
      const pose = getCarPose(prevAngle, false);
      const cosH = Math.cos(pose.heading);
      const sinH = Math.sin(pose.heading);
      const rearX = -10;
      const leftY = -6;
      const rightY = 6;
      skids.push({
        lx: Math.round(pose.x + cosH * rearX - sinH * leftY),
        ly: Math.round(pose.y + sinH * rearX + cosH * leftY),
        rx: Math.round(pose.x + cosH * rearX - sinH * rightY),
        ry: Math.round(pose.y + sinH * rearX + cosH * rightY),
        alpha: Math.max(0.08, 0.72 - i * 0.014),
      });
    }

    const drawBackdrop = () => {
      ctx.imageSmoothingEnabled = false;

      // Dark asphalt base
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle pixel asphalt grain
      ctx.fillStyle = '#111827';
      for (let gx = 4; gx < LOGICAL_W; gx += 12) {
        for (let gy = 4; gy < LOGICAL_H; gy += 12) {
          if ((gx + gy) % 24 === 0) {
            ctx.fillRect(gx, gy, 1, 1);
          }
        }
      }

      // Outer drift circuit boundary ring (pixelated curb blocks)
      const outerSteps = 44;
      for (let i = 0; i < outerSteps; i++) {
        const a = (i / outerSteps) * Math.PI * 2;
        const px = Math.round(cx + Math.cos(a) * 66);
        const py = Math.round(cy + Math.sin(a) * 49);
        ctx.fillStyle = i % 2 === 0 ? '#cc0019' : '#e2e8f0';
        ctx.fillRect(px - 1, py - 1, 3, 2);
      }

      // Dashed inner racing drift guideline
      ctx.fillStyle = '#334155';
      for (let i = 0; i < 32; i++) {
        if (i % 2 === 1) continue;
        const a = (i / 32) * Math.PI * 2;
        const px = Math.round(cx + Math.cos(a) * radiusX);
        const py = Math.round(cy + Math.sin(a) * radiusY);
        ctx.fillRect(px, py, 2, 2);
      }

      // Central Drift Apex Island + Clipping Cone
      ctx.fillStyle = '#141b29';
      ctx.fillRect(cx - 12, cy - 8, 24, 16);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 10, cy - 6, 20, 12);

      // Apex TRD corner curb stripes
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(cx - 12, cy - 8, 6, 2);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(cx - 6, cy - 8, 6, 2);
      ctx.fillStyle = '#e10600';
      ctx.fillRect(cx, cy - 8, 6, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx + 6, cy - 8, 6, 2);

      // Center Pixel Drift Cone
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(cx - 3, cy - 1, 6, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 2, cy - 2, 4, 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(cx - 1, cy - 4, 2, 2);
    };

    const drawPixelSupra = (
      x: number,
      y: number,
      heading: number,
      isBoosted: boolean,
      tick: number
    ) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));

      // Ground drop shadow
      ctx.save();
      ctx.translate(1, 2);
      ctx.rotate(heading);
      ctx.fillStyle = 'rgba(2, 4, 10, 0.72)';
      ctx.fillRect(-14, -7, 28, 14);
      ctx.restore();

      ctx.rotate(heading);

      // Forward headlight glow cone
      ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
      ctx.beginPath();
      ctx.moveTo(13, -5);
      ctx.lineTo(32, -10);
      ctx.lineTo(32, -1);
      ctx.lineTo(13, -3);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(13, 3);
      ctx.lineTo(32, 1);
      ctx.lineTo(32, 10);
      ctx.lineTo(13, 5);
      ctx.closePath();
      ctx.fill();

      // Rear wheels (fixed)
      ctx.fillStyle = '#020617';
      ctx.fillRect(-11, -8, 5, 2);
      ctx.fillRect(-11, 6, 5, 2);

      // Counter-steered Front wheels (angled opposite to drift turn)
      const drawFrontWheel = (wy: number) => {
        ctx.save();
        ctx.translate(8, wy);
        ctx.rotate(-0.44);
        ctx.fillStyle = '#020617';
        ctx.fillRect(-2, -1, 5, 2);
        ctx.restore();
      };
      drawFrontWheel(-7);
      drawFrontWheel(7);

      // Turbo Exhaust Cannon & Backfire Pop
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-14, 3, 2, 2);
      if (isBoosted || tick % 26 < 4) {
        const flameLen = tick % 4 < 2 ? 6 : 4;
        ctx.fillStyle = '#e10600';
        ctx.fillRect(-14 - flameLen, 3, flameLen, 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-14 - Math.max(2, flameLen - 2), 3, 2, 2);
      }

      // Main MK4 Widebody Chassis (Crimson Red)
      ctx.fillStyle = '#990012';
      ctx.fillRect(-13, -6, 26, 12);
      ctx.fillStyle = '#cc0019';
      ctx.fillRect(-12, -6, 25, 12);
      ctx.fillStyle = '#e10600';
      ctx.fillRect(-11, -5, 23, 10);

      // Sculpted Front Splitter & Intercooler Mouth
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(12, -4, 2, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(12, -2, 1, 4);

      // Long Supra Hood + Twin Cooling Vents + Fender Highlights
      ctx.fillStyle = '#f22c3d';
      ctx.fillRect(3, -4, 8, 8);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(6, -3, 3, 2);
      ctx.fillRect(6, 1, 3, 2);

      // Swept-Back Supra Headlights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(10, -5, 3, 2);
      ctx.fillRect(10, 3, 3, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(11, -5, 1, 1);
      ctx.fillRect(11, 4, 1, 1);

      // Targa Cockpit & Wraparound Black Glass
      ctx.fillStyle = '#0b101b';
      ctx.fillRect(-6, -4, 9, 8);
      // Windshield glare
      ctx.fillStyle = '#475569';
      ctx.fillRect(1, -3, 2, 6);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(2, -2, 1, 3);
      // Crimson Targa Roof Panel
      ctx.fillStyle = '#cc0019';
      ctx.fillRect(-3, -3, 4, 6);
      // Rear Fastback Glass
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-6, -3, 3, 6);

      // Signature Supra MK4 Curved High Rear Wing
      ctx.fillStyle = '#870010';
      ctx.fillRect(-13, -7, 3, 14);
      ctx.fillStyle = '#f22c3d';
      ctx.fillRect(-12, -6, 2, 12);

      // Signature Quad Round Pixel Taillights
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-13, -5, 1, 2);
      ctx.fillRect(-13, -2, 1, 1);
      ctx.fillRect(-13, 1, 1, 1);
      ctx.fillRect(-13, 3, 1, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-13, -3, 1, 1);
      ctx.fillRect(-13, 2, 1, 1);

      ctx.restore();
    };

    const renderFrame = () => {
      const isBoosted = boostedRef.current;
      frameCount += 1;

      if (!prefersReduced) {
        t += isBoosted ? 0.058 : 0.038;
      }

      const pose = getCarPose(t, isBoosted);
      const cosH = Math.cos(pose.heading);
      const sinH = Math.sin(pose.heading);

      // World positions of rear left & rear right tires
      const rearX = -10;
      const rlX = pose.x + cosH * rearX - sinH * -6;
      const rlY = pose.y + sinH * rearX + cosH * -6;
      const rrX = pose.x + cosH * rearX - sinH * 6;
      const rrY = pose.y + sinH * rearX + cosH * 6;

      if (!prefersReduced) {
        skids.push({
          lx: Math.round(rlX),
          ly: Math.round(rlY),
          rx: Math.round(rrX),
          ry: Math.round(rrY),
          alpha: isBoosted ? 0.85 : 0.72,
        });
        if (skids.length > 92) skids.shift();

        for (let i = 0; i < skids.length; i++) {
          skids[i].alpha *= 0.985;
        }

        // Spawn chunky pixel tire smoke puffs off rear wheels
        if (frameCount % (isBoosted ? 1 : 2) === 0) {
          const spawnTireSmoke = (sx: number, sy: number) => {
            const kickBack = pose.heading + Math.PI + (Math.random() - 0.5) * 0.8;
            const spd = isBoosted ? 0.45 : 0.28;
            smoke.push({
              x: sx + (Math.random() - 0.5) * 2,
              y: sy + (Math.random() - 0.5) * 2,
              vx: Math.cos(kickBack) * spd,
              vy: Math.sin(kickBack) * spd - 0.08,
              size: isBoosted ? 3 : 2,
              life: 0,
              maxLife: isBoosted ? 26 : 20,
              tone: SMOKE_TONES[Math.floor(Math.random() * SMOKE_TONES.length)],
            });
          };
          spawnTireSmoke(rlX, rlY);
          spawnTireSmoke(rrX, rrY);
        }

        for (let i = smoke.length - 1; i >= 0; i--) {
          const p = smoke[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life += 1;
          if (p.life > p.maxLife * 0.45 && p.size < 4) {
            p.size += 0.08;
          }
          if (p.life >= p.maxLife) {
            smoke.splice(i, 1);
          }
        }
      }

      drawBackdrop();

      // Render curved dual pixel drift skid marks
      for (let i = 0; i < skids.length; i++) {
        const s = skids[i];
        ctx.fillStyle = `rgba(2, 4, 10, ${s.alpha.toFixed(2)})`;
        ctx.fillRect(s.lx, s.ly, 2, 2);
        ctx.fillRect(s.rx, s.ry, 2, 2);
      }

      // Render chunky pixel smoke cubes
      for (let i = 0; i < smoke.length; i++) {
        const p = smoke[i];
        const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.78;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.tone;
        const sz = Math.round(p.size);
        ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
      }
      ctx.globalAlpha = 1;

      drawPixelSupra(pose.x, pose.y, pose.heading, isBoosted, frameCount);

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={onBoostClick}
      disabled={!onBoostClick}
      aria-label={
        onBoostClick
          ? 'Mini rotating pixel drift Supra — click to boost drift angle'
          : 'Mini rotating pixel drift Supra animation'
      }
      className={`group relative block overflow-hidden rounded-xl border border-slate-800 bg-[#090d16] ${
        onBoostClick ? 'cursor-pointer hover:border-boost-400/70 transition-colors' : 'cursor-default'
      } ${className}`}
    >
      <canvas
        ref={canvasRef}
        width={LOGICAL_W}
        height={LOGICAL_H}
        className={`pixel-art-canvas w-full h-auto block ${
          compact ? 'max-w-[140px]' : ''
        }`}
      />
    </button>
  );
};
