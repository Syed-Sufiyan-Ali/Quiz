import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  quizUploadMiddleware,
  generateCustomQuizFromFiles,
  formatUploadErrorMessage,
  UploadedStudyFile,
} from '../../server/quizService';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown>;
  files?: UploadedStudyFile[];
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(payload: unknown): void;
}

function runMultipartUpload(req: VercelRequest, res: VercelResponse) {
  const middleware = quizUploadMiddleware.array('files', 5);
  return new Promise<void>((resolve, reject) => {
    middleware(req as never, res as never, (err?: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  try {
    await runMultipartUpload(req, res);

    const files = req.files ?? [];
    const result = await generateCustomQuizFromFiles({
      files,
      tone: req.body?.tone,
      difficulty: req.body?.difficulty,
      count: req.body?.count,
      subject: req.body?.subject,
    });

    res.status(200).json(result);
  } catch (err) {
    console.error('Quiz generation error:', err);
    const formatted = formatUploadErrorMessage(err);
    res.status(formatted.status).json({ error: formatted.error });
  }
}
