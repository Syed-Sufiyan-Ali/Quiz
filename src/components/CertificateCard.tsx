import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  Award,
  Mail,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  PenTool,
  ShieldCheck,
  Copy,
  Check,
} from 'lucide-react';
import { EMAIL_PATTERN } from '../firebase';
import { SupraDriftLoader } from './SupraDriftLoader';
import { fetchFirewallTicket } from '../utils/firewall';
import {
  CEO_SIGNATORY,
  CODEV_SIGNATORY,
  computeCredentialProof,
} from '../utils/certificateSignatures';

interface CertificateCardProps {
  studentName: string;
  rollNo: string;
  email: string;
  subjectTitle: string;
  accuracy: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  certificateId: string;
  autoSendOnMount?: boolean;
}

type CertificateEdition = 'obsidian' | 'ivory';

export const CertificateCard: React.FC<CertificateCardProps> = ({
  studentName,
  rollNo,
  email,
  subjectTitle,
  accuracy,
  score,
  correctCount,
  totalQuestions,
  certificateId,
  autoSendOnMount = true,
}) => {
  const [recipientEmail, setRecipientEmail] = useState(email);
  const [edition, setEdition] = useState<CertificateEdition>('obsidian');
  const [ceremonyKey, setCeremonyKey] = useState(0);
  const [showProofDetails, setShowProofDetails] = useState(false);
  const [copiedProof, setCopiedProof] = useState(false);
  const [sendState, setSendState] = useState<
    'idle' | 'sending' | 'sent' | 'not_configured' | 'error'
  >('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const autoAttemptedRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 3D Foil Tilt & Specular Hologram Sheen
  const ptrX = useMotionValue(0.5);
  const ptrY = useMotionValue(0.5);
  const smoothX = useSpring(ptrX, { stiffness: 160, damping: 24 });
  const smoothY = useSpring(ptrY, { stiffness: 160, damping: 24 });
  const rotateX = useTransform(smoothY, [0, 1], [3.5, -3.5]);
  const rotateY = useTransform(smoothX, [0, 1], [-4, 4]);
  const sheenLeft = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const sheenTop = useTransform(smoothY, [0, 1], ['0%', '100%']);

  const tierTitle =
    accuracy >= 85
      ? 'Certificate of Distinction'
      : accuracy >= 65
        ? 'Certificate of Merit'
        : 'Certificate of Completion';

  const tierRank =
    accuracy >= 85
      ? 'Honors Division · Tier I'
      : accuracy >= 65
        ? 'Merit Division · Tier II'
        : 'Standard Division · Verified';

  const issuedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  const cleanSubject =
    subjectTitle === 'ALL'
      ? 'Quizera General Assessment'
      : subjectTitle;

  const proof = useMemo(
    () =>
      computeCredentialProof({
        certificateId,
        rollNo,
        studentName,
        score,
        accuracy,
      }),
    [certificateId, rollNo, studentName, score, accuracy]
  );

  const sendCertificateEmail = async (targetEmail: string) => {
    const clean = targetEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(clean)) {
      setSendState('error');
      setStatusMessage('Please enter a valid email address.');
      return;
    }

    setSendState('sending');
    setStatusMessage(null);
    try {
      const ticket = await fetchFirewallTicket('certificate-send');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (ticket) {
        headers['X-Quizera-Firewall'] = ticket;
      }
      const response = await fetch('/api/certificate/send', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          studentName,
          rollNo,
          email: clean,
          subjectTitle: cleanSubject,
          accuracy,
          score,
          correctCount,
          totalQuestions,
          certificateId,
        }),
      });
      const rawText = await response.text();
      let data: {
        error?: string;
        delivered?: boolean;
        message?: string;
      } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          rawText.slice(0, 180) ||
            `Server returned an unexpected response (${response.status}).`
        );
      }
      if (!response.ok) {
        throw new Error(data?.error || 'Could not send certificate email.');
      }
      if (data.delivered) {
        setSendState('sent');
        setStatusMessage(data.message || `Certificate sent to ${clean}.`);
      } else {
        setSendState('not_configured');
        setStatusMessage(
          data.message ||
            'Email delivery server is not configured yet. Download your PNG certificate below or open it via your mail app.'
        );
      }
    } catch (err) {
      setSendState('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to send certificate email.'
      );
    }
  };

  useEffect(() => {
    if (!autoSendOnMount || autoAttemptedRef.current) return;
    if (!EMAIL_PATTERN.test(email.trim())) return;
    autoAttemptedRef.current = true;
    void sendCertificateEmail(email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSendOnMount, email]);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    ptrX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    ptrY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
  };

  const handleCardPointerLeave = () => {
    ptrX.set(0.5);
    ptrY.set(0.5);
  };

  const handleCopyVerificationProof = () => {
    const payload = [
      `QUIZERA VERIFIED CREDENTIAL`,
      `Certificate ID: ${certificateId}`,
      `Verification Hash: SIG-${proof.digest}`,
      `Recipient: ${studentName} (${rollNo})`,
      `Assessment: ${cleanSubject}`,
      `Performance: ${accuracy}% (${correctCount}/${totalQuestions}) · ${score} pts`,
      `Issued: ${issuedDate}`,
      `Authorized Signatories: ${CEO_SIGNATORY.name} (${CEO_SIGNATORY.role}) & ${CODEV_SIGNATORY.name} (${CODEV_SIGNATORY.role})`,
    ].join('\n');
    void navigator.clipboard.writeText(payload);
    setCopiedProof(true);
    window.setTimeout(() => setCopiedProof(false), 2000);
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = edition === 'obsidian';

    // Outer frame & surface
    ctx.fillStyle = isDark ? '#06080E' : '#EFECE6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = isDark ? '#0B0F1A' : '#FCFBF7';
    ctx.fillRect(42, 42, 1516, 1036);

    // Subtle Guilloche hairline borders & corner brackets
    ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.35)' : '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, 1516, 1036);

    ctx.strokeStyle = isDark ? 'rgba(225, 6, 0, 0.42)' : 'rgba(204, 0, 25, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 68, 1464, 984);

    // Subtle decorative corner brackets
    const drawCornerBracket = (bx: number, by: number, dx: number, dy: number) => {
      ctx.strokeStyle = isDark ? '#FBBF24' : '#CC0019';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx + dx * 36, by);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx, by + dy * 36);
      ctx.stroke();
    };
    drawCornerBracket(68, 68, 1, 1);
    drawCornerBracket(1532, 68, -1, 1);
    drawCornerBracket(68, 1052, 1, -1);
    drawCornerBracket(1532, 1052, -1, -1);

    // Supra TRD Tri-Color Top Bar
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(68, 68, 488, 10);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(556, 68, 488, 10);
    ctx.fillStyle = '#E10600';
    ctx.fillRect(1044, 68, 488, 10);

    // Institute Brand Header
    ctx.textAlign = 'center';
    ctx.fillStyle = isDark ? '#FBBF24' : '#CC0019';
    ctx.font = 'bold 26px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('QUIZERA INSTITUTE OF EXCELLENCE', 800, 148);

    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(tierRank.toUpperCase(), 800, 182);

    // Certificate Title
    ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    ctx.font = 'bold 58px "Bricolage Grotesque", Georgia, serif';
    ctx.fillText(tierTitle, 800, 256);

    // Divider line
    ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.28)' : '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(460, 290);
    ctx.lineTo(1140, 290);
    ctx.stroke();

    // Certifies text
    ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
    ctx.font = '24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('This credential is proudly conferred upon', 800, 344);

    // Recipient Name
    ctx.fillStyle = isDark ? '#FFFFFF' : '#0F172A';
    ctx.font = 'bold 62px "Bricolage Grotesque", Georgia, serif';
    ctx.fillText(studentName, 800, 422);

    // Roll & Email
    ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
    ctx.font = '22px "JetBrains Mono", monospace';
    ctx.fillText(`Roll No: ${rollNo}  ·  ${recipientEmail}`, 800, 472);

    // Assessment line
    ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
    ctx.font = '24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('for verified mastery and assessment excellence in', 800, 534);

    ctx.fillStyle = isDark ? '#FBBF24' : '#A80014';
    ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(cleanSubject, 800, 586);

    // Stats Strip
    ctx.fillStyle = isDark ? '#111827' : '#F8FAFC';
    ctx.fillRect(240, 628, 1120, 128);
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 628, 1120, 128);

    // Col 1: Accuracy
    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = 'bold 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('ACCURACY', 425, 672);
    ctx.fillStyle = isDark ? '#34D399' : '#047857';
    ctx.font = 'bold 38px "JetBrains Mono", monospace';
    ctx.fillText(`${accuracy}%`, 425, 724);

    // Col 2: Correct
    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = 'bold 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('QUESTIONS', 800, 672);
    ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    ctx.font = 'bold 38px "JetBrains Mono", monospace';
    ctx.fillText(`${correctCount}/${totalQuestions}`, 800, 724);

    // Col 3: Score
    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = 'bold 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('TOTAL SCORE', 1175, 672);
    ctx.fillStyle = isDark ? '#FBBF24' : '#CC0019';
    ctx.font = 'bold 38px "JetBrains Mono", monospace';
    ctx.fillText(`${score} pts`, 1175, 724);

    // Signatories Row (CEO Syed Sufiyan Ali · Center Gold Seal · Co-Dev Atif Soomro)
    const drawCanvasSignature = (
      paths: string[],
      originX: number,
      originY: number,
      name: string,
      role: string
    ) => {
      ctx.save();
      ctx.translate(originX - 132, originY);
      ctx.scale(1.1, 1.1);
      ctx.strokeStyle = isDark ? '#FDE68A' : '#0F172A';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const d of paths) {
        ctx.stroke(new Path2D(d));
      }
      ctx.restore();

      // Signature baseline
      ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.45)' : '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(originX - 150, originY + 86);
      ctx.lineTo(originX + 150, originY + 86);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.font = 'bold 20px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(name, originX, originY + 114);

      ctx.fillStyle = isDark ? '#FBBF24' : '#CC0019';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText(role.toUpperCase(), originX, originY + 138);
    };

    drawCanvasSignature(
      CEO_SIGNATORY.paths,
      360,
      790,
      CEO_SIGNATORY.name,
      `${CEO_SIGNATORY.role} · Quizera`
    );

    drawCanvasSignature(
      CODEV_SIGNATORY.paths,
      1240,
      790,
      CODEV_SIGNATORY.name,
      `${CODEV_SIGNATORY.role} · Quizera`
    );

    // Center Embossed Institute Gold Seal
    const sealX = 800;
    const sealY = 865;
    ctx.save();
    ctx.beginPath();
    ctx.arc(sealX, sealY, 64, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? 'rgba(251, 191, 36, 0.12)' : 'rgba(204, 0, 25, 0.08)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isDark ? '#FBBF24' : '#CC0019';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sealX, sealY, 53, 0, Math.PI * 2);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = isDark ? '#EA580C' : '#D97706';
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.fillStyle = isDark ? '#FBBF24' : '#CC0019';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText('OFFICIAL SEAL', sealX, sealY - 12);
    ctx.fillStyle = isDark ? '#FFFFFF' : '#0F172A';
    ctx.font = 'bold 18px "Bricolage Grotesque", Arial, sans-serif';
    ctx.fillText('QUIZERA', sealX, sealY + 10);
    ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText('VERIFIED', sealX, sealY + 30);
    ctx.restore();

    // Footer Metadata + 9x9 Verification Matrix on Bottom Right
    ctx.textAlign = 'left';
    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = '19px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(`Issued: ${issuedDate}`, 115, 995);
    ctx.font = '18px "JetBrains Mono", monospace';
    ctx.fillText(`Credential ID: ${certificateId}`, 115, 1024);

    // Draw 9x9 Verification Matrix
    const cell = 6;
    const matX = 1428;
    const matY = 966;
    proof.matrix.forEach((row, r) => {
      row.forEach((filled, c) => {
        if (!filled) return;
        ctx.fillStyle = isDark ? '#FBBF24' : '#0F172A';
        ctx.fillRect(matX + c * cell, matY + r * cell, cell - 1, cell - 1);
      });
    });

    ctx.textAlign = 'right';
    ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
    ctx.font = '16px "JetBrains Mono", monospace';
    ctx.fillText(`SIG-${proof.digest}`, 1412, 1014);

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `Quizera-Certificate-${rollNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
    link.href = dataUrl;
    link.click();
  };

  const mailtoHref = `mailto:${encodeURIComponent(
    recipientEmail.trim()
  )}?subject=${encodeURIComponent(
    `Quizera ${tierTitle} — ${cleanSubject}`
  )}&body=${encodeURIComponent(
    `Quizera ${tierTitle}\n\nAwarded to: ${studentName}\nRoll No: ${rollNo}\nSubject: ${cleanSubject}\nAccuracy: ${accuracy}% (${correctCount}/${totalQuestions})\nScore: ${score} pts\nIssued: ${issuedDate}\nCertificate ID: ${certificateId}\nVerification Hash: SIG-${proof.digest}\nAuthorized Signatories: ${CEO_SIGNATORY.name} (${CEO_SIGNATORY.role}) & ${CODEV_SIGNATORY.name} (${CODEV_SIGNATORY.role})`
  )}`;

  const isObsidian = edition === 'obsidian';

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 animate-pop-in">
      {/* Certificate Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-racing-50 border border-racing-200 flex items-center justify-center text-racing-600 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Your Official Quizera Certificate
            </h2>
            <p className="text-xs text-slate-500">
              Countersigned by {CEO_SIGNATORY.name} &amp; {CODEV_SIGNATORY.name} · Download PNG or email to {recipientEmail || 'your inbox'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Edition Switcher (Obsidian Foil vs Ivory Press) */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setEdition('obsidian')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                isObsidian
                  ? 'bg-carbon-950 text-boost-400 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Obsidian Foil
            </button>
            <button
              type="button"
              onClick={() => setEdition('ivory')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                !isObsidian
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ivory Press
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCeremonyKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <PenTool className="w-3.5 h-3.5 text-racing-600" />
            <span>Replay Signing</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>
        </div>
      </div>

      {/* Interactive 3D Foil Certificate Preview Frame */}
      <div className="bg-slate-100/80 border border-slate-200 rounded-2xl p-4 sm:p-8 relative overflow-hidden">
        <motion.div
          ref={cardRef}
          onPointerMove={handleCardPointerMove}
          onPointerLeave={handleCardPointerLeave}
          style={
            prefersReducedMotion
              ? undefined
              : {
                  rotateX,
                  rotateY,
                  transformPerspective: 1200,
                }
          }
          className={`relative rounded-xl overflow-hidden shadow-2xl border transition-colors duration-300 ${
            isObsidian
              ? 'bg-[#0b0f1a] text-white border-amber-400/35'
              : 'bg-[#fcfbf7] text-slate-900 border-slate-300'
          }`}
        >
          {/* Cursor-Reactive Iridescent Hologram Foil Sheen */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ left: sheenLeft, top: sheenTop }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-3xl pointer-events-none ${
                isObsidian
                  ? 'bg-radial from-amber-400/18 via-racing-500/10 to-transparent'
                  : 'bg-radial from-amber-300/20 via-racing-400/8 to-transparent'
              }`}
            />
          )}

          {/* Top Supra TRD Tri-Color Bar */}
          <div className="supra-trd-stripe h-1.5 w-full relative z-10" aria-hidden="true" />

          {/* Precision Corner Brackets */}
          <div
            aria-hidden="true"
            className={`absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 pointer-events-none ${
              isObsidian ? 'border-boost-400/75' : 'border-racing-600/75'
            }`}
          />
          <div
            aria-hidden="true"
            className={`absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 pointer-events-none ${
              isObsidian ? 'border-boost-400/75' : 'border-racing-600/75'
            }`}
          />
          <div
            aria-hidden="true"
            className={`absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 pointer-events-none ${
              isObsidian ? 'border-boost-400/75' : 'border-racing-600/75'
            }`}
          />
          <div
            aria-hidden="true"
            className={`absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 pointer-events-none ${
              isObsidian ? 'border-boost-400/75' : 'border-racing-600/75'
            }`}
          />

          <div className="relative z-10 p-6 sm:p-10 space-y-6 text-center">
            {/* Institute Crest Header */}
            <div className="space-y-1.5">
              <p
                className={`text-xs font-bold tracking-[0.22em] ${
                  isObsidian ? 'text-boost-400' : 'text-racing-600'
                }`}
              >
                QUIZERA INSTITUTE OF EXCELLENCE
              </p>
              <p
                className={`font-mono text-[11px] font-semibold ${
                  isObsidian ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {tierRank}
              </p>
              <h3
                className={`font-display text-2xl sm:text-4xl font-bold pt-1 ${
                  isObsidian ? 'text-white' : 'text-slate-900'
                }`}
              >
                {tierTitle}
              </h3>
            </div>

            <div
              className={`w-36 h-px mx-auto ${
                isObsidian ? 'bg-amber-400/30' : 'bg-slate-200'
              }`}
            />

            {/* Recipient Block */}
            <div className="space-y-2">
              <p
                className={`text-sm ${
                  isObsidian ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                This credential is proudly conferred upon
              </p>
              <p
                className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${
                  isObsidian ? 'text-white' : 'text-slate-900'
                }`}
              >
                {studentName}
              </p>
              <p
                className={`font-mono text-xs ${
                  isObsidian ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                Roll No: {rollNo} · {recipientEmail}
              </p>
            </div>

            <p
              className={`text-sm ${
                isObsidian ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              for verified mastery and assessment excellence in{' '}
              <span
                className={`font-semibold ${
                  isObsidian ? 'text-boost-400' : 'text-racing-700'
                }`}
              >
                {cleanSubject}
              </span>
            </p>

            {/* Telemetry Stats Bar */}
            <div
              className={`grid grid-cols-3 gap-4 max-w-xl mx-auto border rounded-xl p-4 ${
                isObsidian
                  ? 'bg-carbon-900/90 border-slate-800'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div>
                <span
                  className={`text-[11px] font-semibold block ${
                    isObsidian ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  ACCURACY
                </span>
                <span
                  className={`font-mono text-lg sm:text-xl font-bold tabular-nums ${
                    isObsidian ? 'text-emerald-400' : 'text-emerald-700'
                  }`}
                >
                  {accuracy}%
                </span>
              </div>
              <div>
                <span
                  className={`text-[11px] font-semibold block ${
                    isObsidian ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  QUESTIONS
                </span>
                <span
                  className={`font-mono text-lg sm:text-xl font-bold tabular-nums ${
                    isObsidian ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {correctCount}/{totalQuestions}
                </span>
              </div>
              <div>
                <span
                  className={`text-[11px] font-semibold block ${
                    isObsidian ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  SCORE
                </span>
                <span
                  className={`font-mono text-lg sm:text-xl font-bold tabular-nums ${
                    isObsidian ? 'text-boost-400' : 'text-racing-600'
                  }`}
                >
                  {score} pts
                </span>
              </div>
            </div>

            {/* Dual Digital Signatures + Central Embossed Seal */}
            <div
              key={ceremonyKey}
              className="grid grid-cols-1 sm:grid-cols-3 items-center gap-6 pt-3 max-w-3xl mx-auto"
            >
              {/* CEO Signature: Syed Sufiyan Ali */}
              <div className="space-y-1.5 text-center">
                <div className="h-16 flex items-center justify-center">
                  <svg
                    viewBox="0 0 240 72"
                    className="w-48 h-16 overflow-visible"
                    aria-label={`Digital signature of ${CEO_SIGNATORY.name}`}
                  >
                    {CEO_SIGNATORY.paths.map((d, idx) => (
                      <motion.path
                        key={idx}
                        d={d}
                        fill="none"
                        stroke={isObsidian ? '#fde68a' : '#0f172a'}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={
                          prefersReducedMotion
                            ? { pathLength: 1, opacity: 1 }
                            : { pathLength: 0, opacity: 0.25 }
                        }
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{
                          delay: 0.15 + idx * 0.22,
                          duration: 0.45,
                          ease: 'easeOut',
                        }}
                      />
                    ))}
                  </svg>
                </div>
                <div
                  className={`border-t pt-1.5 ${
                    isObsidian ? 'border-amber-400/35' : 'border-slate-300'
                  }`}
                >
                  <p
                    className={`text-sm font-bold ${
                      isObsidian ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {CEO_SIGNATORY.name}
                  </p>
                  <p
                    className={`font-mono text-[11px] font-semibold ${
                      isObsidian ? 'text-boost-400' : 'text-racing-600'
                    }`}
                  >
                    {CEO_SIGNATORY.role} · Quizera
                  </p>
                </div>
              </div>

              {/* Center Animated Embossed Gold/Crimson Institute Seal */}
              <div className="flex justify-center">
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { scale: 1, rotate: -6, opacity: 1 }
                      : { scale: 1.55, rotate: -18, opacity: 0 }
                  }
                  animate={{ scale: 1, rotate: -6, opacity: 1 }}
                  transition={{
                    delay: 0.65,
                    type: 'spring',
                    stiffness: 240,
                    damping: 16,
                  }}
                  className={`w-24 h-24 rounded-full border-2 flex flex-col items-center justify-center relative ${
                    isObsidian
                      ? 'border-boost-400 bg-boost-400/10 text-boost-400 shadow-lg shadow-boost-500/15'
                      : 'border-racing-600 bg-racing-50 text-racing-700'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`absolute inset-1.5 rounded-full border border-dashed ${
                      isObsidian ? 'border-turbo-500/80' : 'border-boost-600/70'
                    }`}
                  />
                  <span className="font-mono text-[9px] font-bold tracking-widest">
                    OFFICIAL
                  </span>
                  <span
                    className={`font-display text-xs font-bold tracking-tight ${
                      isObsidian ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    QUIZERA
                  </span>
                  <span className="font-mono text-[9px] font-semibold">
                    VERIFIED
                  </span>
                </motion.div>
              </div>

              {/* Co-Developer Signature: Atif Soomro */}
              <div className="space-y-1.5 text-center">
                <div className="h-16 flex items-center justify-center">
                  <svg
                    viewBox="0 0 240 72"
                    className="w-48 h-16 overflow-visible"
                    aria-label={`Digital signature of ${CODEV_SIGNATORY.name}`}
                  >
                    {CODEV_SIGNATORY.paths.map((d, idx) => (
                      <motion.path
                        key={idx}
                        d={d}
                        fill="none"
                        stroke={isObsidian ? '#fde68a' : '#0f172a'}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={
                          prefersReducedMotion
                            ? { pathLength: 1, opacity: 1 }
                            : { pathLength: 0, opacity: 0.25 }
                        }
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{
                          delay: 0.35 + idx * 0.22,
                          duration: 0.45,
                          ease: 'easeOut',
                        }}
                      />
                    ))}
                  </svg>
                </div>
                <div
                  className={`border-t pt-1.5 ${
                    isObsidian ? 'border-amber-400/35' : 'border-slate-300'
                  }`}
                >
                  <p
                    className={`text-sm font-bold ${
                      isObsidian ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {CODEV_SIGNATORY.name}
                  </p>
                  <p
                    className={`font-mono text-[11px] font-semibold ${
                      isObsidian ? 'text-boost-400' : 'text-racing-600'
                    }`}
                  >
                    {CODEV_SIGNATORY.role} · Quizera
                  </p>
                </div>
              </div>
            </div>

            {/* Footer with Interactive Cryptographic Verification Matrix */}
            <div
              className={`flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t text-xs ${
                isObsidian
                  ? 'border-slate-800 text-slate-400'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              <div className="text-left space-y-0.5">
                <p>Issued: {issuedDate}</p>
                <p className="font-mono">Certificate ID: {certificateId}</p>
              </div>

              <button
                type="button"
                onClick={() => setShowProofDetails((v) => !v)}
                className={`inline-flex items-center gap-3 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                  isObsidian
                    ? 'bg-carbon-900/90 border-slate-800 hover:border-boost-400/60 text-slate-200'
                    : 'bg-white border-slate-200 hover:border-racing-400 text-slate-800'
                }`}
                title="Inspect cryptographic credential verification stamp"
              >
                <div
                  className="grid grid-cols-9 gap-[1.5px] shrink-0"
                  aria-hidden="true"
                >
                  {proof.matrix.flatMap((row, r) =>
                    row.map((filled, c) => (
                      <span
                        key={`${r}-${c}`}
                        className={`w-[3px] h-[3px] ${
                          filled
                            ? isObsidian
                              ? 'bg-boost-400'
                              : 'bg-slate-900'
                            : 'bg-transparent'
                        }`}
                      />
                    ))
                  )}
                </div>
                <div className="text-left font-mono text-[11px] leading-tight">
                  <span className="flex items-center gap-1 font-semibold">
                    <ShieldCheck
                      className={`w-3.5 h-3.5 ${
                        isObsidian ? 'text-boost-400' : 'text-racing-600'
                      }`}
                    />
                    <span>SIG-{proof.digest}</span>
                  </span>
                  <span
                    className={
                      isObsidian ? 'text-slate-400' : 'text-slate-500'
                    }
                  >
                    {showProofDetails ? 'Hide Proof' : 'Verify Seal'}
                  </span>
                </div>
              </button>
            </div>

            {showProofDetails && (
              <div
                className={`rounded-xl border p-4 text-left font-mono text-xs space-y-2 ${
                  isObsidian
                    ? 'bg-carbon-950/90 border-slate-800 text-slate-300'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-boost-500">
                    SIGNED CREDENTIAL PAYLOAD
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyVerificationProof}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-white hover:bg-slate-700 cursor-pointer text-[11px]"
                  >
                    {copiedProof ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Proof</span>
                      </>
                    )}
                  </button>
                </div>
                <p>
                  Hash: SIG-{proof.digest} · ID: {certificateId} · Signatories:{' '}
                  {CEO_SIGNATORY.name} (CEO), {CODEV_SIGNATORY.name} (Co-Dev)
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Email Certificate Delivery Controls */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="student@example.com"
              aria-label="Certificate recipient email"
              className="w-full pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-racing-600"
            />
          </div>
          <button
            type="button"
            disabled={sendState === 'sending'}
            onClick={() => void sendCertificateEmail(recipientEmail)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            {sendState === 'sending' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sending Email...</span>
              </>
            ) : (
              <>
                <Mail className="w-4 h-4 text-racing-600" />
                <span>
                  {sendState === 'sent' ? 'Resend Certificate Email' : 'Send to Email'}
                </span>
              </>
            )}
          </button>
          <a
            href={mailtoHref}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-racing-700 bg-racing-50 border border-racing-200 rounded-xl hover:bg-racing-100 whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Mail App</span>
          </a>
        </div>

        {sendState === 'sending' && (
          <SupraDriftLoader
            variant="compact"
            title="Dispatching Quizera Certificate..."
            subtitle={`Delivering verified achievement credential to ${recipientEmail}`}
          />
        )}

        {statusMessage && (
          <div
            className={`text-xs flex items-start gap-2 rounded-lg p-2.5 ${
              sendState === 'sent'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : sendState === 'error'
                  ? 'bg-red-50 text-red-900 border border-red-200'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
            }`}
          >
            {sendState === 'sent' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMessage}</span>
          </div>
        )}
      </div>
    </section>
  );
};
