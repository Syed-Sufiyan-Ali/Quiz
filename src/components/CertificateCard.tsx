import React, { useState, useEffect, useRef } from 'react';
import {
  Award,
  Mail,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { EMAIL_PATTERN } from '../firebase';
import { S1000RRRevLoader } from './S1000RRRevLoader';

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
  const [sendState, setSendState] = useState<
    'idle' | 'sending' | 'sent' | 'not_configured' | 'error'
  >('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const autoAttemptedRef = useRef(false);

  const tierTitle =
    accuracy >= 85
      ? 'Certificate of Distinction'
      : accuracy >= 65
        ? 'Certificate of Merit'
        : 'Certificate of Completion';

  const issuedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const cleanSubject =
    subjectTitle === 'ALL'
      ? 'Quizera General Assessment'
      : subjectTitle;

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
      const response = await fetch('/api/certificate/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background & card frame
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(48, 48, 1504, 1024);

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 1504, 1024);

    ctx.strokeStyle = 'rgba(204, 0, 25, 0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(78, 78, 1444, 964);

    // BMW M Motorsport Tri-Color Top Bar
    ctx.fillStyle = '#00A1E4';
    ctx.fillRect(78, 78, 481, 10);
    ctx.fillStyle = '#1C69D4';
    ctx.fillRect(559, 78, 482, 10);
    ctx.fillStyle = '#E10600';
    ctx.fillRect(1041, 78, 481, 10);

    // Header brand
    ctx.textAlign = 'center';
    ctx.fillStyle = '#CC0019';
    ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('QUIZERA', 800, 170);

    // Certificate Title
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText(tierTitle, 800, 250);

    // Divider line
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(480, 290);
    ctx.lineTo(1120, 290);
    ctx.stroke();

    // Certifies text
    ctx.fillStyle = '#475569';
    ctx.font = '28px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('This certificate is proudly awarded to', 800, 365);

    // Recipient Name
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(studentName, 800, 455);

    // Roll & Email
    ctx.fillStyle = '#334155';
    ctx.font = '24px "JetBrains Mono", monospace';
    ctx.fillText(`Roll No: ${rollNo}  ·  ${recipientEmail}`, 800, 512);

    // Assessment line
    ctx.fillStyle = '#475569';
    ctx.font = '27px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('for successfully completing the Quizera assessment in', 800, 595);

    ctx.fillStyle = '#A80014';
    ctx.font = 'bold 36px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(cleanSubject, 800, 655);

    // Stats Box
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(240, 725, 1120, 148);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 725, 1120, 148);

    // Col 1: Accuracy
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 18px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('ACCURACY', 425, 775);
    ctx.fillStyle = '#047857';
    ctx.font = 'bold 42px "JetBrains Mono", monospace';
    ctx.fillText(`${accuracy}%`, 425, 832);

    // Col 2: Correct
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 18px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('QUESTIONS', 800, 775);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 42px "JetBrains Mono", monospace';
    ctx.fillText(`${correctCount}/${totalQuestions}`, 800, 832);

    // Col 3: Score
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 18px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('TOTAL SCORE', 1175, 775);
    ctx.fillStyle = '#CC0019';
    ctx.font = 'bold 42px "JetBrains Mono", monospace';
    ctx.fillText(`${score} pts`, 1175, 832);

    // Footer
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(`Issued: ${issuedDate}`, 140, 975);

    ctx.textAlign = 'right';
    ctx.font = '22px "JetBrains Mono", monospace';
    ctx.fillText(`Certificate ID: ${certificateId}`, 1460, 975);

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
    `Quizera ${tierTitle}\n\nAwarded to: ${studentName}\nRoll No: ${rollNo}\nSubject: ${cleanSubject}\nAccuracy: ${accuracy}% (${correctCount}/${totalQuestions})\nScore: ${score} pts\nIssued: ${issuedDate}\nCertificate ID: ${certificateId}`
  )}`;

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 animate-pop-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-racing-50 border border-racing-200 flex items-center justify-center text-racing-600 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Your Quizera Certificate
            </h2>
            <p className="text-xs text-slate-500">
              Download as a high-resolution PNG or email a copy to {recipientEmail || 'your inbox'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-racing-600 hover:bg-racing-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Download PNG Certificate</span>
        </button>
      </div>

      {/* Visual Certificate Preview Frame */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-10 text-center space-y-5 relative">
        <div className="border border-racing-200/80 bg-white rounded-xl overflow-hidden shadow-xs">
          <div className="bmw-m-stripe h-1.5 w-full" aria-hidden="true" />
          <div className="p-6 sm:p-10 space-y-5">
            <p className="text-xs font-bold tracking-[0.22em] text-racing-600 uppercase">
              Quizera Official Credential
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {tierTitle}
            </h3>
          <div className="w-24 h-px bg-slate-200 mx-auto" />
          <p className="text-sm text-slate-500">This certificate is proudly awarded to</p>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {studentName}
            </p>
            <p className="font-mono text-xs text-slate-600 mt-1">
              Roll No: {rollNo} · {recipientEmail}
            </p>
          </div>
          <p className="text-sm text-slate-600">
            for completing <span className="font-semibold text-racing-700">{cleanSubject}</span>
          </p>

          <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">
                ACCURACY
              </span>
              <span className="font-mono text-lg sm:text-xl font-bold text-emerald-700 tabular-nums">
                {accuracy}%
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">
                CORRECT
              </span>
              <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
                {correctCount}/{totalQuestions}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">
                SCORE
              </span>
              <span className="font-mono text-lg sm:text-xl font-bold text-racing-600 tabular-nums">
                {score} pts
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-3 text-xs text-slate-500 border-t border-slate-100">
            <span>Issued: {issuedDate}</span>
            <span className="font-mono">Certificate ID: {certificateId}</span>
          </div>
          </div>
        </div>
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
          <S1000RRRevLoader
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
