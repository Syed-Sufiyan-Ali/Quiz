import type { IncomingMessage, ServerResponse } from 'node:http';
import nodemailer from 'nodemailer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

class HttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
  const tier =
    params.accuracy >= 85
      ? 'Certificate of Distinction'
      : params.accuracy >= 65
        ? 'Certificate of Merit'
        : 'Certificate of Completion';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="840" viewBox="0 0 1200 840">
  <rect width="1200" height="840" fill="#F8FAFC"/>
  <rect x="32" y="32" width="1136" height="776" rx="20" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="52" y="52" width="1096" height="736" rx="14" fill="none" stroke="#CC0019" stroke-width="3" stroke-opacity="0.22"/>
  <rect x="52" y="52" width="365" height="8" fill="#00A1E4"/>
  <rect x="417" y="52" width="366" height="8" fill="#1C69D4"/>
  <rect x="783" y="52" width="365" height="8" fill="#E10600"/>
  <text x="600" y="130" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-weight="700" fill="#CC0019" letter-spacing="4">QUIZERA</text>
  <text x="600" y="185" text-anchor="middle" font-family="Georgia, serif" font-size="44" font-weight="700" fill="#0F172A">${tier}</text>
  <line x1="360" y1="215" x2="840" y2="215" stroke="#E2E8F0" stroke-width="2"/>
  <text x="600" y="278" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" fill="#475569">This certifies that</text>
  <text x="600" y="346" text-anchor="middle" font-family="Georgia, serif" font-size="48" font-weight="700" fill="#0F172A">${safeName}</text>
  <text x="600" y="392" text-anchor="middle" font-family="Courier New, monospace" font-size="20" fill="#334155">Roll No: ${safeRoll}</text>
  <text x="600" y="458" text-anchor="middle" font-family="Arial, sans-serif" font-size="21" fill="#475569">has successfully completed the assessment in</text>
  <text x="600" y="504" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="700" fill="#A80014">${safeSubject}</text>
  <rect x="200" y="556" width="800" height="106" rx="14" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
  <text x="335" y="598" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#64748B">ACCURACY</text>
  <text x="335" y="636" text-anchor="middle" font-family="Courier New, monospace" font-size="28" font-weight="700" fill="#047857">${params.accuracy}%</text>
  <text x="600" y="598" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#64748B">QUESTIONS</text>
  <text x="600" y="636" text-anchor="middle" font-family="Courier New, monospace" font-size="28" font-weight="700" fill="#0F172A">${params.correctCount}/${params.totalQuestions}</text>
  <text x="865" y="598" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#64748B">SCORE</text>
  <text x="865" y="636" text-anchor="middle" font-family="Courier New, monospace" font-size="28" font-weight="700" fill="#CC0019">${params.score} pts</text>
  <text x="120" y="732" font-family="Arial, sans-serif" font-size="15" fill="#64748B">Issued: ${safeDate}</text>
  <text x="1080" y="732" text-anchor="end" font-family="Courier New, monospace" font-size="15" fill="#64748B">ID: ${safeCertId}</text>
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
  const tier =
    params.accuracy >= 85
      ? 'Certificate of Distinction'
      : params.accuracy >= 65
        ? 'Certificate of Merit'
        : 'Certificate of Completion';

  return `
  <div style="font-family: Arial, Helvetica, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
    <div style="max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; text-align: center;">
      <table style="width: 100%; border-collapse: collapse; height: 6px;"><tr><td style="background:#00a1e4;width:33.33%;"></td><td style="background:#1c69d4;width:33.33%;"></td><td style="background:#e10600;width:33.34%;"></td></tr></table>
      <div style="padding: 36px;">
      <p style="margin: 0 0 8px; font-size: 13px; font-weight: 700; letter-spacing: 3px; color: #cc0019; text-transform: uppercase;">Quizera</p>
      <h1 style="margin: 0 0 16px; font-size: 28px; color: #0f172a;">${tier}</h1>
      <p style="margin: 0 0 10px; font-size: 15px; color: #475569;">This certifies that</p>
      <p style="margin: 0 0 6px; font-size: 30px; font-weight: 700; color: #0f172a;">${safeName}</p>
      <p style="margin: 0 0 20px; font-size: 14px; font-family: monospace; color: #334155;">Roll No: ${safeRoll}</p>
      <p style="margin: 0 0 8px; font-size: 15px; color: #475569;">has completed the assessment in</p>
      <p style="margin: 0 0 24px; font-size: 20px; font-weight: 700; color: #a80014;">${safeSubject}</p>
      <table style="width: 100%; border-collapse: collapse; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin-bottom: 24px;">
        <tr>
          <td style="padding: 16px; border-right: 1px solid #e2e8f0;">
            <div style="font-size: 11px; color: #64748b; text-transform: uppercase;">Accuracy</div>
            <div style="font-size: 22px; font-weight: 700; color: #047857; margin-top: 4px;">${params.accuracy}%</div>
          </td>
          <td style="padding: 16px; border-right: 1px solid #e2e8f0;">
            <div style="font-size: 11px; color: #64748b; text-transform: uppercase;">Correct</div>
            <div style="font-size: 22px; font-weight: 700; color: #0f172a; margin-top: 4px;">${params.correctCount}/${params.totalQuestions}</div>
          </td>
          <td style="padding: 16px;">
            <div style="font-size: 11px; color: #64748b; text-transform: uppercase;">Score</div>
            <div style="font-size: 22px; font-weight: 700; color: #cc0019; margin-top: 4px;">${params.score} pts</div>
          </td>
        </tr>
      </table>
      <p style="margin: 0; font-size: 12px; color: #64748b;">Issued on ${safeDate} · Certificate ID: ${safeCertId}</p>
      <p style="margin: 12px 0 0; font-size: 12px; color: #64748b;">Your vector certificate file (Quizera-Certificate.svg) is attached to this email.</p>
      </div>
    </div>
  </div>`;
}

async function readJsonBody(
  req: VercelRequest
): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    const parsed = JSON.parse(req.body || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 256 * 1024) {
      throw new HttpError(413, 'Request body is too large.');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  return parsed && typeof parsed === 'object'
    ? (parsed as Record<string, unknown>)
    : {};
}

export default async function handler(
  req: VercelRequest,
  res: ServerResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    const rawBody = await readJsonBody(req);

    const studentName = sanitizeHeaderValue(
      String(rawBody?.studentName ?? '')
    ).slice(0, 60);
    const rollNo = sanitizeHeaderValue(String(rawBody?.rollNo ?? '')).slice(
      0,
      32
    );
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
      Math.min(100, Math.round(Number(rawBody?.accuracy) || 0))
    );
    const score = Math.max(
      0,
      Math.min(25000, Math.round(Number(rawBody?.score) || 0))
    );

    if (studentName.length < 2 || rollNo.length < 2) {
      throw new HttpError(
        400,
        'Student name and roll number are required for the certificate.'
      );
    }
    if (email.length < 5 || !EMAIL_REGEX.test(email)) {
      throw new HttpError(400, 'Please enter a valid recipient email address.');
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
      process.env.SMTP_FROM?.trim() ||
      smtpUser ||
      'Quizera <noreply@quizera.app>';
    const resendApiKey = process.env.RESEND_API_KEY?.trim();

    if (smtpHost && smtpUser && smtpPass) {
      const mailer =
        (nodemailer as unknown as { default?: typeof nodemailer }).default ??
        nodemailer;

      const transporter = mailer.createTransport({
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

      sendJson(res, 200, {
        delivered: true,
        configured: true,
        provider: 'smtp',
        message: `Certificate sent to ${email}.`,
      });
      return;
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
        const detail = await resendRes.text();
        throw new HttpError(
          502,
          `Email service returned ${resendRes.status}: ${detail}`
        );
      }

      sendJson(res, 200, {
        delivered: true,
        configured: true,
        provider: 'resend',
        message: `Certificate sent to ${email}.`,
      });
      return;
    }

    sendJson(res, 200, {
      delivered: false,
      configured: false,
      message:
        'Automatic email sending is not configured yet (add SMTP_* or RESEND_API_KEY in Environment Variables / Secrets). You can download your Quizera Certificate below right now.',
    });
  } catch (err) {
    if (err instanceof HttpError) {
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }
    if (err instanceof SyntaxError) {
      sendJson(res, 400, { error: 'Invalid JSON request payload.' });
      return;
    }
    const rawMsg =
      err instanceof Error ? err.message : 'Failed to send certificate email.';
    console.error('Certificate email error:', err);
    if (
      rawMsg.includes('535') ||
      rawMsg.includes('BadCredentials') ||
      rawMsg.includes('Username and Password not accepted')
    ) {
      sendJson(res, 500, {
        error:
          'Gmail rejected the SMTP login. Make sure SMTP_PASS is a 16-character Google App Password (with 2-Step Verification turned on), not your regular Gmail password.',
      });
      return;
    }
    sendJson(res, 500, { error: rawMsg });
  }
}
