import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import multer from 'multer';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

export const config = {
  api: {
    bodyParser: false,
  },
};

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);
const ALLOWED_COUNTS = new Set([5, 10, 20, 40, 50]);
const ALLOWED_TONES = new Set(['Conceptual', 'Critical Thinking', 'Theory']);
const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const RATE_BUCKETS = new Map<string, number[]>();

interface UploadedStudyFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown>;
  files?: UploadedStudyFile[];
}

class HttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function applySecurityHeaders(res: ServerResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains'
  );
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, private'
  );
  res.setHeader('Pragma', 'no-cache');
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  applySecurityHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(',')[0].trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress ?? 'unknown').slice(0, 64);
}

function checkOriginFirewall(req: IncomingMessage): { ok: boolean; reason?: string } {
  const fetchSite = String(req.headers['sec-fetch-site'] ?? '').toLowerCase();
  if (fetchSite === 'cross-site') {
    return { ok: false, reason: 'Blocked cross-site request.' };
  }

  const originHeader = req.headers.origin;
  if (typeof originHeader !== 'string' || !originHeader.trim()) {
    return { ok: true };
  }

  const allowed = new Set<string>(['localhost', '127.0.0.1', 'quizayra.vercel.app']);
  for (const candidate of [
    req.headers['x-forwarded-host'],
    req.headers.host,
    process.env.APP_URL,
    process.env.VERCEL_URL,
  ]) {
    const val = Array.isArray(candidate) ? candidate[0] : candidate;
    if (!val || typeof val !== 'string') continue;
    try {
      const parsed = val.includes('://') ? new URL(val) : new URL(`https://${val}`);
      if (parsed.hostname) allowed.add(parsed.hostname.toLowerCase());
    } catch {
      const hostOnly = val.split(':')[0].trim().toLowerCase();
      if (hostOnly) allowed.add(hostOnly);
    }
  }

  try {
    const originHost = new URL(originHeader).hostname.toLowerCase();
    const ok =
      allowed.has(originHost) ||
      originHost.endsWith('.vercel.app') ||
      originHost.endsWith('.run.app');
    return ok ? { ok: true } : { ok: false, reason: 'Blocked untrusted request origin.' };
  } catch {
    return { ok: false, reason: 'Invalid request origin header.' };
  }
}

function getSecretMaterial(): string | null {
  return (
    process.env.FIREWALL_SECRET?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.SMTP_PASS?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    null
  );
}

function verifyEncryptedTicket(req: IncomingMessage): { ok: boolean; reason?: string } {
  const secret = getSecretMaterial();
  if (!secret) return { ok: true };

  const rawHeader = req.headers['x-quizera-firewall'];
  const token = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!token || typeof token !== 'string') {
    return { ok: false, reason: 'Missing encrypted security ticket. Refresh and try again.' };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    return { ok: false, reason: 'Malformed security ticket.' };
  }

  try {
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
      return { ok: false, reason: 'Invalid security ticket structure.' };
    }

    const key = crypto
      .createHash('sha256')
      .update(`quizera-aes-256-gcm-firewall-v1:${secret}`)
      .digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(Buffer.from('quizera:quiz-generate', 'utf8'));
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString('utf8');

    const parsed = JSON.parse(plaintext) as {
      v?: number;
      purpose?: string;
      exp?: number;
      ua?: string;
    };
    if (parsed.v !== 1 || parsed.purpose !== 'quiz-generate') {
      return { ok: false, reason: 'Security ticket scope mismatch.' };
    }
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return { ok: false, reason: 'Security ticket expired. Please retry.' };
    }

    const ua = String(req.headers['user-agent'] ?? 'unknown').slice(0, 300);
    const expectedUa = crypto.createHash('sha256').update(ua).digest('hex').slice(0, 24);
    const actualUa = String(parsed.ua ?? '');
    if (
      actualUa.length !== expectedUa.length ||
      !crypto.timingSafeEqual(Buffer.from(actualUa, 'utf8'), Buffer.from(expectedUa, 'utf8'))
    ) {
      return { ok: false, reason: 'Security client binding mismatch.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'Encrypted firewall check failed.' };
  }
}

function checkRateLimit(
  ip: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (RATE_BUCKETS.size > 2000) {
    for (const [k, list] of RATE_BUCKETS.entries()) {
      if (list.every((t) => now - t >= windowMs)) RATE_BUCKETS.delete(k);
    }
  }
  const recent = (RATE_BUCKETS.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
    RATE_BUCKETS.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  RATE_BUCKETS.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function verifyFileMagicBytes(
  buffer: Buffer,
  mimeType: string,
  originalName: string
): { ok: boolean; error?: string } {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, error: `"${originalName}" is empty and cannot be processed.` };
  }
  const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  if (normalizedMime === 'application/pdf') {
    const head = buffer.subarray(0, Math.min(32, buffer.length)).toString('latin1');
    return head.includes('%PDF-')
      ? { ok: true }
      : { ok: false, error: `"${originalName}" failed PDF file signature verification.` };
  }
  if (normalizedMime === 'image/png') {
    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return buffer.length >= 8 && pngSig.every((b, idx) => buffer[idx] === b)
      ? { ok: true }
      : { ok: false, error: `"${originalName}" failed PNG image signature verification.` };
  }
  if (normalizedMime === 'image/jpeg') {
    return buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
      ? { ok: true }
      : { ok: false, error: `"${originalName}" failed JPEG image signature verification.` };
  }
  return { ok: false, error: `"${originalName}" has an unsupported file signature.` };
}

function stripControlChars(value: string): string {
  return value.replace(/[\x00-\x1f\x7f]+/g, ' ').trim();
}

const multerFactory =
  (multer as unknown as { default?: typeof multer }).default ?? multer;

const uploadMiddleware = multerFactory({
  storage: multerFactory.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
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

function runMultipartUpload(req: VercelRequest, res: ServerResponse) {
  const middleware = uploadMiddleware.array('files', 5);
  return new Promise<void>((resolve, reject) => {
    middleware(req as never, res as never, (err?: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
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

  const originCheck = checkOriginFirewall(req);
  if (!originCheck.ok) {
    sendJson(res, 403, { error: originCheck.reason || 'Blocked request origin.' });
    return;
  }

  const ticketCheck = verifyEncryptedTicket(req);
  if (!ticketCheck.ok) {
    sendJson(res, 403, { error: ticketCheck.reason || 'Firewall verification failed.' });
    return;
  }

  const ip = getClientIp(req);
  const ipRate = checkRateLimit(ip, 10, 10 * 60 * 1000);
  if (!ipRate.allowed) {
    res.setHeader('Retry-After', String(ipRate.retryAfterSec));
    sendJson(res, 429, {
      error: `Too many quiz generation requests. Please wait ${ipRate.retryAfterSec}s.`,
    });
    return;
  }

  try {
    await runMultipartUpload(req, res);

    const files = req.files ?? [];
    if (files.length === 0) {
      throw new HttpError(
        400,
        'Please upload at least one PDF, PNG, or JPG study file.'
      );
    }

    for (const file of files) {
      const sigCheck = verifyFileMagicBytes(
        file.buffer,
        file.mimetype,
        path.basename(file.originalname).slice(0, 80)
      );
      if (!sigCheck.ok) {
        throw new HttpError(400, sigCheck.error || 'Invalid uploaded file signature.');
      }
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new HttpError(
        500,
        'GEMINI_API_KEY is not configured. Please add it in Vercel Environment Variables.'
      );
    }

    const rawTone = stripControlChars(String(req.body?.tone ?? 'Conceptual'));
    const tone = ALLOWED_TONES.has(rawTone) ? rawTone : 'Conceptual';

    const rawDifficulty = stripControlChars(
      String(req.body?.difficulty ?? 'Medium')
    );
    const difficulty = ALLOWED_DIFFICULTIES.has(rawDifficulty)
      ? rawDifficulty
      : 'Medium';

    const rawCount = Number(req.body?.count ?? 10);
    const count = ALLOWED_COUNTS.has(rawCount)
      ? rawCount
      : Math.min(50, Math.max(5, Math.round(rawCount) || 10));

    const rawSubject = stripControlChars(String(req.body?.subject ?? ''));
    const safeFileNames = files.map((f) =>
      path.basename(f.originalname).replace(/[^\w.\- ]+/g, '_').slice(0, 60)
    );
    const firstBaseName = path
      .basename(safeFileNames[0] || 'study', path.extname(safeFileNames[0] || ''))
      .replace(/[_-]+/g, ' ')
      .trim();
    const subjectTitle = (rawSubject || firstBaseName || 'Custom Study Deck')
      .replace(/\s+/g, ' ')
      .slice(0, 60);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const fileParts = files.map((file) => ({
      inlineData: {
        mimeType: file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype,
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

    const promptText = `Analyze the attached study material (${safeFileNames.join(
      ', '
    )}) on the subject "${subjectTitle}".
Generate EXACTLY ${count} multiple-choice questions (MCQs) strictly grounded in the uploaded content.

Requirements:
- Tone: ${tone}. ${toneGuidance[tone]}
- Difficulty: ${difficulty}. ${difficultyGuidance[difficulty]}
- Every question MUST have exactly 4 distinct, plausible answer options (no "All of the above" and never reference option letters like "Both A and B" so options can be safely shuffled), 1 correctIndex (0, 1, 2, or 3), a short helpful hint (1 sentence), a concise explanation (1-2 sentences citing the concept from the material), and a short slideRef (e.g., "Page 3 · Core Concept" or "Diagram · Section 2").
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
          thinkingLevel: count >= 40 ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM,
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
      throw new HttpError(
        502,
        'The AI returned an incomplete JSON response. Try generating with 10 or 20 questions or a clearer file.'
      );
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new HttpError(
        422,
        'Could not extract enough study content from the uploaded files to build questions.'
      );
    }

    const sanitizedQuestions = parsed
      .slice(0, 50)
      .map((item, idx) => {
        const obj = item as Record<string, unknown>;
        const optsRaw = Array.isArray(obj.options)
          ? obj.options.map((o) => String(o ?? '').trim().slice(0, 300)).filter(Boolean)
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
        const questionText = String(obj.question ?? '').trim().slice(0, 600);
        if (!questionText) return null;

        const codeText = String(obj.code ?? '').trim().slice(0, 1200);
        const codeLang =
          String(obj.codeLanguage ?? '').toLowerCase() === 'sql'
            ? 'sql'
            : 'java';

        return {
          id: 1000 + idx + 1,
          lecture: subjectTitle,
          category: tone,
          slideRef: `${difficulty} · ${String(obj.slideRef ?? 'Uploaded Material').trim()}`.slice(0, 80),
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
            (String(obj.hint ?? '').trim() ||
              'Re-read the key definitions and relationships in your uploaded notes.').slice(0, 300),
          explanation:
            (String(obj.explanation ?? '').trim() ||
              'This option directly matches the concept described in your uploaded material.').slice(0, 500),
        };
      })
      .filter((q): q is NonNullable<typeof q> => q !== null);

    if (sanitizedQuestions.length === 0) {
      throw new HttpError(
        422,
        'No valid 4-option MCQs could be generated from these files. Please upload clearer notes or slides.'
      );
    }

    sendJson(res, 200, {
      subjectTitle,
      tone,
      difficulty,
      requestedCount: count,
      questions: sanitizedQuestions,
    });
  } catch (err) {
    console.error(
      'Quiz generation error:',
      err instanceof Error ? err.message : 'Unknown error'
    );
    if (err instanceof multerFactory.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        sendJson(res, 400, { error: 'Each file must be 15 MB or smaller.' });
        return;
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        sendJson(res, 400, {
          error: 'You can upload up to 5 files at one time.',
        });
        return;
      }
      sendJson(res, 400, { error: err.message });
      return;
    }
    if (err instanceof HttpError) {
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }
    sendJson(res, 500, {
      error: 'Unable to generate custom quiz right now. Please try again.',
    });
  }
}
