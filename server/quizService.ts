import path from 'path';
import multer from 'multer';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { HttpServiceError } from './certificateService';
import { verifyFileMagicBytes } from './firewall';

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);
const ALLOWED_COUNTS = new Set([5, 10, 20, 40, 50]);
const ALLOWED_TONES = new Set(['Conceptual', 'Critical Thinking', 'Theory']);
const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);

function stripControlChars(value: string): string {
  return value.replace(/[\x00-\x1f\x7f]+/g, ' ').trim();
}

export const quizUploadMiddleware = multer({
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
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpServiceError(
      500,
      'GEMINI_API_KEY is not configured. Please add it in Settings -> Secrets or Vercel Environment Variables.'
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

export interface UploadedStudyFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}

export interface GenerateQuizInput {
  files: UploadedStudyFile[];
  tone?: unknown;
  difficulty?: unknown;
  count?: unknown;
  subject?: unknown;
}

export async function generateCustomQuizFromFiles(input: GenerateQuizInput) {
  const files = input.files ?? [];
  if (files.length === 0) {
    throw new HttpServiceError(
      400,
      'Please upload at least one PDF, PNG, or JPG study file.'
    );
  }

  for (const file of files) {
    const safeName = path.basename(file.originalname).slice(0, 80);
    const sig = verifyFileMagicBytes(file.buffer, file.mimetype, safeName);
    if (!sig.ok) {
      throw new HttpServiceError(
        400,
        sig.error || 'Uploaded file failed signature verification.'
      );
    }
  }

  const rawTone = stripControlChars(String(input.tone ?? 'Conceptual'));
  const tone = ALLOWED_TONES.has(rawTone) ? rawTone : 'Conceptual';

  const rawDifficulty = stripControlChars(String(input.difficulty ?? 'Medium'));
  const difficulty = ALLOWED_DIFFICULTIES.has(rawDifficulty)
    ? rawDifficulty
    : 'Medium';

  const rawCount = Number(input.count ?? 10);
  const count = ALLOWED_COUNTS.has(rawCount)
    ? rawCount
    : Math.min(50, Math.max(5, Math.round(rawCount) || 10));

  const rawSubject = stripControlChars(String(input.subject ?? ''));
  const firstSafeName = path
    .basename(files[0].originalname)
    .replace(/[^\w.\- ]+/g, '_')
    .slice(0, 60);
  const firstBaseName = path
    .basename(firstSafeName, path.extname(firstSafeName))
    .replace(/[_-]+/g, ' ')
    .trim();
  const subjectTitle = (rawSubject || firstBaseName || 'Custom Study Deck')
    .replace(/\s+/g, ' ')
    .slice(0, 60);

  const ai = getAiClient();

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

  const promptText = `Analyze the attached study material (${files
    .map((f) => f.originalname)
    .join(', ')}) on the subject "${subjectTitle}".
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
    throw new HttpServiceError(
      502,
      'The AI returned an incomplete JSON response. Try generating with 10 or 20 questions or a clearer file.'
    );
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new HttpServiceError(
      422,
      'Could not extract enough study content from the uploaded files to build questions.'
    );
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
        rawIdx === 0 || rawIdx === 1 || rawIdx === 2 || rawIdx === 3 ? rawIdx : 0;
      const questionText = String(obj.question ?? '').trim();
      if (!questionText) return null;

      const codeText = String(obj.code ?? '').trim();
      const codeLang =
        String(obj.codeLanguage ?? '').toLowerCase() === 'sql' ? 'sql' : 'java';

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
    throw new HttpServiceError(
      422,
      'No valid 4-option MCQs could be generated from these files. Please upload clearer notes or slides.'
    );
  }

  return {
    subjectTitle,
    tone,
    difficulty,
    requestedCount: count,
    questions: sanitizedQuestions,
  };
}

export function formatUploadErrorMessage(err: unknown): {
  status: number;
  error: string;
} {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return { status: 400, error: 'Each file must be 15 MB or smaller.' };
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return {
        status: 400,
        error: 'You can upload up to 5 files at one time.',
      };
    }
    return { status: 400, error: err.message };
  }
  if (err instanceof HttpServiceError) {
    return { status: err.statusCode, error: err.message };
  }
  if (err instanceof Error) {
    return { status: 500, error: err.message };
  }
  return {
    status: 500,
    error: 'Unexpected error while generating custom quiz.',
  };
}
