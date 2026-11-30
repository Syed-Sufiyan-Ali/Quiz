import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);
const ALLOWED_COUNTS = new Set([5, 10, 20, 40, 50]);
const ALLOWED_TONES = new Set(['Conceptual', 'Critical Thinking', 'Theory']);
const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB per file
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const validExt = ['.pdf', '.png', '.jpg', '.jpeg'].includes(ext);
    const normalizedMime =
      file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;

    if (ALLOWED_MIMES.has(normalizedMime) && validExt) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, PNG, and JPG/JPEG files are supported.'));
    }
  },
});

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in Settings -> Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.post(
    '/api/quiz/generate',
    upload.array('files', 5),
    async (req: Request, res: Response) => {
      try {
        const files = (req.files as Express.Multer.File[] | undefined) ?? [];
        if (files.length === 0) {
          res.status(400).json({
            error: 'Please upload at least one PDF, PNG, or JPG study file.',
          });
          return;
        }

        const rawTone = String(req.body?.tone ?? 'Conceptual').trim();
        const tone = ALLOWED_TONES.has(rawTone) ? rawTone : 'Conceptual';

        const rawDifficulty = String(req.body?.difficulty ?? 'Medium').trim();
        const difficulty = ALLOWED_DIFFICULTIES.has(rawDifficulty)
          ? rawDifficulty
          : 'Medium';

        const rawCount = Number(req.body?.count ?? 10);
        const count = ALLOWED_COUNTS.has(rawCount)
          ? rawCount
          : Math.min(50, Math.max(5, Math.round(rawCount) || 10));

        const rawSubject = String(req.body?.subject ?? '').trim();
        const firstBaseName = path
          .basename(files[0].originalname, path.extname(files[0].originalname))
          .replace(/[_-]+/g, ' ')
          .trim();
        const subjectTitle = (rawSubject || firstBaseName || 'Custom Study Deck')
          .replace(/\s+/g, ' ')
          .slice(0, 60);

        const ai = getAiClient();

        const fileParts = files.map((file) => ({
          inlineData: {
            mimeType:
              file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype,
            data: file.buffer.toString('base64'),
          },
        }));

        const toneGuidance: Record<string, string> = {
          Conceptual:
            'Focus on how mechanisms work, cause-and-effect relationships, and distinguishing related ideas rather than rote trivia.',
          'Critical Thinking':
            'Focus on multi-step reasoning, spotting subtle flaws or edge cases, debugging scenarios, and evaluating trade-offs.',
          Theory:
            'Focus on core principles, formal definitions, classifications, structural properties, and foundational rules.',
        };

        const difficultyGuidance: Record<string, string> = {
          Easy: 'Keep questions clear and foundational with straightforward distractors.',
          Medium:
            'Make questions moderately challenging with plausible distractors that test genuine comprehension.',
          Hard: 'Make questions demanding with subtle distinctions, applied edge cases, and strong distractors.',
        };

        const promptText = `Analyze the attached study material (${files
          .map((f) => f.originalname)
          .join(', ')}) on the subject "${subjectTitle}".
Generate EXACTLY ${count} multiple-choice questions (MCQs) strictly grounded in the uploaded content.

Requirements:
- Tone: ${tone}. ${toneGuidance[tone]}
- Difficulty: ${difficulty}. ${difficultyGuidance[difficulty]}
- Every question MUST have exactly 4 distinct, plausible answer options (no "All of the above" unless strictly necessary), 1 correctIndex (0, 1, 2, or 3), a short helpful hint (1 sentence), a concise explanation (1-2 sentences citing the concept from the material), and a short slideRef (e.g., "Page 3 · Core Concept" or "Diagram · Section 2").
- If a question involves code or formulas, put only plain readable text or clean short code lines in codeSnippet if helpful, otherwise omit codeSnippet.
- Keep options crisp and balanced in length so the correct answer is not obvious by length.
- Distribute correctIndex fairly evenly across 0, 1, 2, and 3.`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [...fileParts, { text: promptText }],
          },
          config: {
            systemInstruction:
              'You are an expert university educator creating accurate, well-structured multiple-choice assessments directly from uploaded PDFs and study images. Output strictly valid JSON matching the schema.',
            responseMimeType: 'application/json',
            thinkingConfig: {
              thinkingLevel:
                count >= 40 ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM,
            },
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  slideRef: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  hint: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  code: {
                    type: Type.STRING,
                    description:
                      'Optional short code or formula snippet if relevant, empty string if not needed.',
                  },
                  codeLanguage: {
                    type: Type.STRING,
                    description: 'Optional "java" or "sql", empty string if not needed.',
                  },
                },
                required: [
                  'question',
                  'slideRef',
                  'options',
                  'correctIndex',
                  'hint',
                  'explanation',
                ],
              },
            },
          },
        });

        const rawJson = (response.text ?? '[]').trim();
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          res.status(502).json({
            error:
              'The AI returned an incomplete JSON response. Try generating with 10 or 20 questions or a clearer file.',
          });
          return;
        }

        if (!Array.isArray(parsed) || parsed.length === 0) {
          res.status(422).json({
            error:
              'Could not extract enough study content from the uploaded files to build questions.',
          });
          return;
        }

        const sanitizedQuestions = parsed
          .slice(0, 50)
          .map((item, idx) => {
            const obj = item as Record<string, unknown>;
            const optsRaw = Array.isArray(obj.options)
              ? obj.options.map((o) => String(o ?? '').trim()).filter(Boolean)
              : [];
            if (optsRaw.length < 4) return null;
            const options: [string, string, string, string] = [
              optsRaw[0],
              optsRaw[1],
              optsRaw[2],
              optsRaw[3],
            ];
            const rawIdx = Number(obj.correctIndex);
            const correctIndex: 0 | 1 | 2 | 3 =
              rawIdx === 0 || rawIdx === 1 || rawIdx === 2 || rawIdx === 3
                ? rawIdx
                : 0;
            const questionText = String(obj.question ?? '').trim();
            if (!questionText) return null;

            const codeText = String(obj.code ?? '').trim();
            const codeLang =
              String(obj.codeLanguage ?? '').toLowerCase() === 'sql'
                ? 'sql'
                : 'java';

            return {
              id: 1000 + idx + 1,
              lecture: subjectTitle,
              category: tone,
              slideRef: `${difficulty} · ${String(obj.slideRef ?? 'Uploaded Material').trim()}`,
              question: questionText,
              ...(codeText
                ? {
                    codeSnippet: {
                      language: codeLang as 'java' | 'sql',
                      code: codeText,
                    },
                  }
                : {}),
              options,
              correctIndex,
              hint:
                String(obj.hint ?? '').trim() ||
                'Re-read the key definitions and relationships in your uploaded notes.',
              explanation:
                String(obj.explanation ?? '').trim() ||
                'This option directly matches the concept described in your uploaded material.',
            };
          })
          .filter((q): q is NonNullable<typeof q> => q !== null);

        if (sanitizedQuestions.length === 0) {
          res.status(422).json({
            error:
              'No valid 4-option MCQs could be generated from these files. Please upload clearer notes or slides.',
          });
          return;
        }

        res.json({
          subjectTitle,
          tone,
          difficulty,
          requestedCount: count,
          questions: sanitizedQuestions,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unexpected error while generating custom quiz.';
        console.error('Quiz generation error:', err);
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    '/api/certificate/send',
    express.json({ limit: '256kb' }),
    async (req: Request, res: Response) => {
      try {
        const studentName = sanitizeHeaderValue(
          String(req.body?.studentName ?? '')
        ).slice(0, 60);
        const rollNo = sanitizeHeaderValue(String(req.body?.rollNo ?? '')).slice(
          0,
          32
        );
        const email = sanitizeHeaderValue(
          String(req.body?.email ?? '').toLowerCase()
        ).slice(0, 120);
        const subjectTitle =
          sanitizeHeaderValue(String(req.body?.subjectTitle ?? '')).slice(
            0,
            80
          ) || 'Quizera Assessment';
        const certificateId =
          sanitizeHeaderValue(String(req.body?.certificateId ?? '')).slice(
            0,
            40
          ) || `QZ-${Date.now().toString(36).toUpperCase()}`;

        const totalQuestions = Math.max(
          1,
          Math.min(50, Math.round(Number(req.body?.totalQuestions) || 1))
        );
        const correctCount = Math.max(
          0,
          Math.min(totalQuestions, Math.round(Number(req.body?.correctCount) || 0))
        );
        const accuracy = Math.max(
          0,
          Math.min(100, Math.round(Number(req.body?.accuracy) || 0))
        );
        const score = Math.max(
          0,
          Math.min(25000, Math.round(Number(req.body?.score) || 0))
        );

        if (studentName.length < 2 || rollNo.length < 2) {
          res.status(400).json({
            error: 'Student name and roll number are required for the certificate.',
          });
          return;
        }
        if (email.length < 5 || !EMAIL_REGEX.test(email)) {
          res.status(400).json({
            error: 'Please enter a valid recipient email address.',
          });
          return;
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

        const smtpHost = process.env.SMTP_HOST?.trim();
        const smtpUser = process.env.SMTP_USER?.trim();
        const smtpPass = process.env.SMTP_PASS?.trim();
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
                filename: `Quizera-Certificate-${rollNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`,
                content: svgContent,
                contentType: 'image/svg+xml',
              },
            ],
          });

          res.json({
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
                  filename: `Quizera-Certificate-${rollNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`,
                  content: Buffer.from(svgContent, 'utf8').toString('base64'),
                },
              ],
            }),
          });

          if (!resendRes.ok) {
            const detail = await resendRes.text();
            throw new Error(`Email service returned ${resendRes.status}: ${detail}`);
          }

          res.json({
            delivered: true,
            configured: true,
            provider: 'resend',
            message: `Certificate sent to ${email}.`,
          });
          return;
        }

        res.json({
          delivered: false,
          configured: false,
          message:
            'Automatic email sending is not configured yet (add SMTP_* or RESEND_API_KEY in Settings -> Secrets). You can download your Quizera Certificate below right now.',
        });
      } catch (err) {
        console.error('Certificate email error:', err);
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Failed to send certificate email.',
        });
      }
    }
  );

  // Error handler for Multer upload limits/validation
  app.use(
    (
      err: unknown,
      _req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res
            .status(400)
            .json({ error: 'Each file must be 15 MB or smaller.' });
          return;
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          res
            .status(400)
            .json({ error: 'You can upload up to 5 files at one time.' });
          return;
        }
        res.status(400).json({ error: err.message });
        return;
      }
      if (err instanceof Error) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
