import nodemailer from 'nodemailer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface CertificateEmailResult {
  delivered: boolean;
  configured: boolean;
  provider?: 'smtp' | 'resend';
  message: string;
}

export class HttpServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\x00-\x1f\x7f\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function computeSealDigest(seed: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

function buildCertificateSvg(params: {
  studentName: string;
  rollNo: string;
  subjectTitle: string;
  accuracy: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  issuedDate: string;
  certificateId: string;
}): string {
  const safeName = escapeHtml(params.studentName);
  const safeRoll = escapeHtml(params.rollNo);
  const safeSubject = escapeHtml(params.subjectTitle);
  const safeDate = escapeHtml(params.issuedDate);
  const safeCertId = escapeHtml(params.certificateId);
  const sealSig = computeSealDigest(
    `${params.certificateId}|${params.rollNo}|${params.studentName}|${params.score}`
  );
  const tier =
    params.accuracy >= 85
      ? 'Certificate of Distinction'
      : params.accuracy >= 65
        ? 'Certificate of Merit'
        : 'Certificate of Completion';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="840" viewBox="0 0 1200 840">
  <rect width="1200" height="840" fill="#06080E"/>
  <rect x="32" y="32" width="1136" height="776" rx="18" fill="#0B0F1A" stroke="#FBBF24" stroke-opacity="0.38" stroke-width="2.5"/>
  <rect x="52" y="52" width="1096" height="736" rx="12" fill="none" stroke="#E10600" stroke-width="2" stroke-opacity="0.35"/>
  <rect x="52" y="52" width="365" height="8" fill="#FBBF24"/>
  <rect x="417" y="52" width="366" height="8" fill="#EA580C"/>
  <rect x="783" y="52" width="365" height="8" fill="#E10600"/>
  <path d="M52 84 L52 52 L84 52 M1116 52 L1148 52 L1148 84 M52 756 L52 788 L84 788 M1116 788 L1148 788 L1148 756" fill="none" stroke="#FBBF24" stroke-width="3"/>
  <text x="600" y="114" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#FBBF24" letter-spacing="4">QUIZERA INSTITUTE OF EXCELLENCE</text>
  <text x="600" y="168" text-anchor="middle" font-family="Georgia, serif" font-size="42" font-weight="700" fill="#FFFFFF">${tier}</text>
  <line x1="360" y1="196" x2="840" y2="196" stroke="#FBBF24" stroke-opacity="0.3" stroke-width="1.5"/>
  <text x="600" y="246" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="#94A3B8">This credential is proudly conferred upon</text>
  <text x="600" y="308" text-anchor="middle" font-family="Georgia, serif" font-size="46" font-weight="700" fill="#FFFFFF">${safeName}</text>
  <text x="600" y="346" text-anchor="middle" font-family="Courier New, monospace" font-size="18" fill="#CBD5E1">Roll No: ${safeRoll}</text>
  <text x="600" y="396" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="#94A3B8">for verified mastery and assessment excellence in</text>
  <text x="600" y="438" text-anchor="middle" font-family="Arial, sans-serif" font-size="25" font-weight="700" fill="#FBBF24">${safeSubject}</text>
  <rect x="200" y="472" width="800" height="96" rx="12" fill="#111827" stroke="#334155" stroke-width="1.5"/>
  <text x="335" y="508" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#94A3B8">ACCURACY</text>
  <text x="335" y="544" text-anchor="middle" font-family="Courier New, monospace" font-size="26" font-weight="700" fill="#34D399">${params.accuracy}%</text>
  <text x="600" y="508" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#94A3B8">QUESTIONS</text>
  <text x="600" y="544" text-anchor="middle" font-family="Courier New, monospace" font-size="26" font-weight="700" fill="#FFFFFF">${params.correctCount}/${params.totalQuestions}</text>
  <text x="865" y="508" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#94A3B8">SCORE</text>
  <text x="865" y="544" text-anchor="middle" font-family="Courier New, monospace" font-size="26" font-weight="700" fill="#FBBF24">${params.score} pts</text>

  <g transform="translate(145, 594)">
    <path d="M 18 46 C 8 28, 34 10, 44 20 C 52 28, 22 44, 24 54 C 26 60, 42 52, 48 42 C 52 36, 56 46, 62 44 C 68 42, 72 34, 76 42 C 80 48, 86 36, 92 42 M 96 42 C 92 22, 114 10, 118 22 C 122 32, 98 48, 108 52 C 116 54, 124 38, 130 44 C 136 48, 140 24, 146 18 C 150 14, 144 48, 152 46 C 158 44, 162 36, 168 44 C 172 48, 178 36, 184 44 M 188 46 C 194 26, 202 16, 206 32 C 208 42, 200 48, 214 40 C 220 36, 224 44, 228 38 M 34 58 C 96 52, 162 50, 224 54" fill="none" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="0" y1="74" x2="240" y2="74" stroke="#FBBF24" stroke-opacity="0.45" stroke-width="1.2"/>
    <text x="120" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#FFFFFF">Syed Sufiyan Ali</text>
    <text x="120" y="116" text-anchor="middle" font-family="Courier New, monospace" font-size="12" font-weight="700" fill="#FBBF24">INSTITUTE CEO · QUIZERA</text>
  </g>

  <g transform="translate(600, 656)">
    <circle cx="0" cy="0" r="46" fill="#FBBF24" fill-opacity="0.12" stroke="#FBBF24" stroke-width="2.5"/>
    <circle cx="0" cy="0" r="38" fill="none" stroke="#EA580C" stroke-width="1.5" stroke-dasharray="4 3"/>
    <text x="0" y="-10" text-anchor="middle" font-family="Courier New, monospace" font-size="10" font-weight="700" fill="#FBBF24">OFFICIAL SEAL</text>
    <text x="0" y="8" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">QUIZERA</text>
    <text x="0" y="24" text-anchor="middle" font-family="Courier New, monospace" font-size="9" font-weight="700" fill="#94A3B8">VERIFIED</text>
  </g>

  <g transform="translate(815, 594)">
    <path d="M 22 52 C 32 28, 46 10, 52 16 C 58 22, 54 44, 62 48 C 68 50, 74 34, 80 20 C 82 14, 78 48, 88 46 C 94 44, 100 34, 106 44 M 28 38 C 46 34, 66 32, 92 30 M 114 46 C 106 26, 132 12, 138 22 C 144 32, 116 48, 126 52 C 136 54, 144 38, 152 42 C 158 46, 164 38, 170 42 C 176 46, 182 36, 188 42 C 194 48, 200 36, 208 42 C 214 46, 220 38, 226 42 M 118 58 C 154 54, 192 52, 224 55" fill="none" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="0" y1="74" x2="240" y2="74" stroke="#FBBF24" stroke-opacity="0.45" stroke-width="1.2"/>
    <text x="120" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#FFFFFF">Atif Soomro</text>
    <text x="120" y="116" text-anchor="middle" font-family="Courier New, monospace" font-size="12" font-weight="700" fill="#FBBF24">CO-DEVELOPER · QUIZERA</text>
  </g>

  <text x="100" y="758" font-family="Arial, sans-serif" font-size="14" fill="#94A3B8">Issued: ${safeDate}</text>
  <text x="1100" y="758" text-anchor="end" font-family="Courier New, monospace" font-size="14" fill="#CBD5E1">ID: ${safeCertId} · SIG-${sealSig}</text>
</svg>`;
}

function buildCertificateEmailHtml(params: {
  studentName: string;
  rollNo: string;
  subjectTitle: string;
  accuracy: number;
  score: number;
  correctCount: number;
  totalQuestions: number;
  issuedDate: string;
  certificateId: string;
}): string {
  const safeName = escapeHtml(params.studentName);
  const safeRoll = escapeHtml(params.rollNo);
  const safeSubject = escapeHtml(params.subjectTitle);
  const safeDate = escapeHtml(params.issuedDate);
  const safeCertId = escapeHtml(params.certificateId);
  const sealSig = computeSealDigest(
    `${params.certificateId}|${params.rollNo}|${params.studentName}|${params.score}`
  );
  const tier =
    params.accuracy >= 85
      ? 'Certificate of Distinction'
      : params.accuracy >= 65
        ? 'Certificate of Merit'
        : 'Certificate of Completion';

  return `
  <div style="font-family: Arial, Helvetica, sans-serif; background-color: #06080e; padding: 32px 16px; color: #f8fafc;">
    <div style="max-width: 640px; margin: 0 auto; background: #0b0f1a; border: 1px solid #fbbf24; border-radius: 16px; overflow: hidden; text-align: center;">
      <table style="width: 100%; border-collapse: collapse; height: 6px;"><tr><td style="background:#fbbf24;width:33.33%;"></td><td style="background:#ea580c;width:33.33%;"></td><td style="background:#e10600;width:33.34%;"></td></tr></table>
      <div style="padding: 36px;">
      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 3px; color: #fbbf24; text-transform: uppercase;">Quizera Institute of Excellence</p>
      <h1 style="margin: 0 0 16px; font-size: 28px; color: #ffffff;">${tier}</h1>
      <p style="margin: 0 0 10px; font-size: 15px; color: #94a3b8;">This credential is proudly conferred upon</p>
      <p style="margin: 0 0 6px; font-size: 30px; font-weight: 700; color: #ffffff;">${safeName}</p>
      <p style="margin: 0 0 20px; font-size: 14px; font-family: monospace; color: #cbd5e1;">Roll No: ${safeRoll}</p>
      <p style="margin: 0 0 8px; font-size: 15px; color: #94a3b8;">for verified mastery in</p>
      <p style="margin: 0 0 24px; font-size: 20px; font-weight: 700; color: #fbbf24;">${safeSubject}</p>
      <table style="width: 100%; border-collapse: collapse; background: #111827; border: 1px solid #334155; border-radius: 12px; margin-bottom: 24px;">
        <tr>
          <td style="padding: 16px; border-right: 1px solid #334155;">
            <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Accuracy</div>
            <div style="font-size: 22px; font-weight: 700; color: #34d399; margin-top: 4px;">${params.accuracy}%</div>
          </td>
          <td style="padding: 16px; border-right: 1px solid #334155;">
            <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Correct</div>
            <div style="font-size: 22px; font-weight: 700; color: #ffffff; margin-top: 4px;">${params.correctCount}/${params.totalQuestions}</div>
          </td>
          <td style="padding: 16px;">
            <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Score</div>
            <div style="font-size: 22px; font-weight: 700; color: #fbbf24; margin-top: 4px;">${params.score} pts</div>
          </td>
        </tr>
      </table>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="width: 50%; padding: 8px 12px; text-align: center;">
            <div style="font-family: Georgia, serif; font-style: italic; font-size: 18px; color: #fde68a; border-bottom: 1px solid #475569; padding-bottom: 6px; margin-bottom: 6px;">Syed Sufiyan Ali</div>
            <div style="font-size: 12px; font-weight: 700; color: #ffffff;">Syed Sufiyan Ali</div>
            <div style="font-size: 10px; font-family: monospace; color: #fbbf24;">INSTITUTE CEO · QUIZERA</div>
          </td>
          <td style="width: 50%; padding: 8px 12px; text-align: center;">
            <div style="font-family: Georgia, serif; font-style: italic; font-size: 18px; color: #fde68a; border-bottom: 1px solid #475569; padding-bottom: 6px; margin-bottom: 6px;">Atif Soomro</div>
            <div style="font-size: 12px; font-weight: 700; color: #ffffff;">Atif Soomro</div>
            <div style="font-size: 10px; font-family: monospace; color: #fbbf24;">CO-DEVELOPER · QUIZERA</div>
          </td>
        </tr>
      </table>
      <p style="margin: 0; font-size: 12px; color: #94a3b8;">Issued on ${safeDate} · ID: ${safeCertId} · SIG-${sealSig}</p>
      <p style="margin: 12px 0 0; font-size: 12px; color: #94a3b8;">Your signed vector certificate file (Quizera-Certificate.svg) is attached to this email.</p>
      </div>
    </div>
  </div>`;
}

export async function dispatchCertificateEmail(
  rawBody: Record<string, unknown>
): Promise<CertificateEmailResult> {
  const studentName = sanitizeHeaderValue(
    String(rawBody?.studentName ?? '')
  ).slice(0, 60);
  const rollNo = sanitizeHeaderValue(String(rawBody?.rollNo ?? '')).slice(0, 32);
  const email = sanitizeHeaderValue(
    String(rawBody?.email ?? '').toLowerCase()
  ).slice(0, 120);
  const subjectTitle =
    sanitizeHeaderValue(String(rawBody?.subjectTitle ?? '')).slice(0, 80) ||
    'Quizera Assessment';
  const certificateId =
    sanitizeHeaderValue(String(rawBody?.certificateId ?? '')).slice(0, 40) ||
    `QZ-${Date.now().toString(36).toUpperCase()}`;

  const totalQuestions = Math.max(
    1,
    Math.min(50, Math.round(Number(rawBody?.totalQuestions) || 1))
  );
  const correctCount = Math.max(
    0,
    Math.min(totalQuestions, Math.round(Number(rawBody?.correctCount) || 0))
  );
  const accuracy = Math.max(
    0,
    Math.min(100, Math.round((correctCount / totalQuestions) * 100))
  );
  const score = Math.max(
    0,
    Math.min(correctCount * 300, Math.round(Number(rawBody?.score) || 0))
  );

  if (studentName.length < 2 || rollNo.length < 2) {
    throw new HttpServiceError(
      400,
      'Student name and roll number are required for the certificate.'
    );
  }
  if (email.length < 5 || !EMAIL_REGEX.test(email)) {
    throw new HttpServiceError(
      400,
      'Please enter a valid recipient email address.'
    );
  }

  const issuedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const certParams = {
    studentName,
    rollNo,
    subjectTitle,
    accuracy,
    score,
    correctCount,
    totalQuestions,
    issuedDate,
    certificateId,
  };

  const htmlBody = buildCertificateEmailHtml(certParams);
  const svgContent = buildCertificateSvg(certParams);
  const mailSubject = `Your Quizera Certificate — ${subjectTitle} (${accuracy}%)`;
  const safeRollFile = rollNo.replace(/[^a-zA-Z0-9_-]/g, '_');

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const rawSmtpPass = process.env.SMTP_PASS?.trim();
  const smtpPass =
    smtpHost?.toLowerCase().includes('gmail') && rawSmtpPass
      ? rawSmtpPass.replace(/\s+/g, '')
      : rawSmtpPass;
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const smtpFrom =
    process.env.SMTP_FROM?.trim() || smtpUser || 'Quizera <noreply@quizera.app>';
  const resendApiKey = process.env.RESEND_API_KEY?.trim();

  if (smtpHost && smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: smtpFrom,
      to: email,
      subject: mailSubject,
      html: htmlBody,
      attachments: [
        {
          filename: `Quizera-Certificate-${safeRollFile}.svg`,
          content: svgContent,
          contentType: 'image/svg+xml',
        },
      ],
    });

    return {
      delivered: true,
      configured: true,
      provider: 'smtp',
      message: `Certificate sent to ${email}.`,
    };
  }

  if (resendApiKey) {
    const resendFrom =
      process.env.SMTP_FROM?.trim() || 'Quizera <onboarding@resend.dev>';
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [email],
        subject: mailSubject,
        html: htmlBody,
        attachments: [
          {
            filename: `Quizera-Certificate-${safeRollFile}.svg`,
            content: Buffer.from(svgContent, 'utf8').toString('base64'),
          },
        ],
      }),
    });

    if (!resendRes.ok) {
      throw new HttpServiceError(
        502,
        `Email delivery provider rejected the request (${resendRes.status}).`
      );
    }

    return {
      delivered: true,
      configured: true,
      provider: 'resend',
      message: `Certificate sent to ${email}.`,
    };
  }

  return {
    delivered: false,
    configured: false,
    message:
      'Automatic email sending is not configured yet (add SMTP_* or RESEND_API_KEY in Environment Variables / Secrets). You can download your Quizera Certificate below right now.',
  };
}
