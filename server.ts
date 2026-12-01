import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  dispatchCertificateEmail,
  HttpServiceError,
} from './server/certificateService';
import {
  quizUploadMiddleware,
  generateCustomQuizFromFiles,
  formatUploadErrorMessage,
} from './server/quizService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.post(
    '/api/quiz/generate',
    quizUploadMiddleware.array('files', 5),
    async (req: Request, res: Response) => {
      try {
        const files = (req.files as Express.Multer.File[] | undefined) ?? [];
        const result = await generateCustomQuizFromFiles({
          files,
          tone: req.body?.tone,
          difficulty: req.body?.difficulty,
          count: req.body?.count,
          subject: req.body?.subject,
        });
        res.json(result);
      } catch (err) {
        console.error('Quiz generation error:', err);
        const formatted = formatUploadErrorMessage(err);
        res.status(formatted.status).json({ error: formatted.error });
      }
    }
  );

  app.post(
    '/api/certificate/send',
    express.json({ limit: '256kb' }),
    async (req: Request, res: Response) => {
      try {
        const result = await dispatchCertificateEmail(
          (req.body ?? {}) as Record<string, unknown>
        );
        res.json(result);
      } catch (err) {
        if (err instanceof HttpServiceError) {
          res.status(err.statusCode).json({ error: err.message });
          return;
        }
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
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (err) {
        const formatted = formatUploadErrorMessage(err);
        res.status(formatted.status).json({ error: formatted.error });
        return;
      }
      next();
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
