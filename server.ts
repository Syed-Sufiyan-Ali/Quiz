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
import {
  applySecurityHeaders,
  checkOriginFirewall,
  checkRateLimit,
  checkCertificateEmailSpamLimit,
  getClientIp,
  issueEncryptedFirewallTicket,
  verifyEncryptedFirewallTicket,
  stripPrototypeKeys,
  type FirewallPurpose,
} from './server/firewall';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Global security headers across UI and API responses
  app.use((req: Request, res: Response, next: NextFunction) => {
    applySecurityHeaders(res, { isApi: req.path.startsWith('/api/') });
    next();
  });

  // Encrypted firewall handshake endpoint
  app.get('/api/firewall/token', (req: Request, res: Response) => {
    const originCheck = checkOriginFirewall(req);
    if (!originCheck.ok) {
      res
        .status(403)
        .json({ error: originCheck.reason || 'Blocked cross-origin request.' });
      return;
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit('fw-token', ip, 45, 5 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: `Too many security handshake requests. Please wait ${rate.retryAfterSec}s.`,
      });
      return;
    }

    const purposeRaw = String(req.query.purpose ?? '');
    if (
      purposeRaw !== 'certificate-send' &&
      purposeRaw !== 'quiz-generate'
    ) {
      res.status(400).json({ error: 'Invalid firewall ticket scope.' });
      return;
    }

    const ticket = issueEncryptedFirewallTicket(
      req,
      purposeRaw as FirewallPurpose
    );
    res.json({ mode: 'aes-256-gcm', ticket });
  });

  app.post(
    '/api/quiz/generate',
    (req: Request, res: Response, next: NextFunction) => {
      const originCheck = checkOriginFirewall(req);
      if (!originCheck.ok) {
        res
          .status(403)
          .json({ error: originCheck.reason || 'Blocked request origin.' });
        return;
      }

      const ticketCheck = verifyEncryptedFirewallTicket(req, 'quiz-generate');
      if (!ticketCheck.ok) {
        res.status(403).json({
          error: ticketCheck.reason || 'Firewall verification failed.',
        });
        return;
      }

      const ip = getClientIp(req);
      const rate = checkRateLimit('quiz-gen', ip, 10, 10 * 60 * 1000);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: `Too many quiz generation requests. Please wait ${rate.retryAfterSec}s.`,
        });
        return;
      }

      next();
    },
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
        console.error(
          'Quiz generation error:',
          err instanceof Error ? err.message : 'Unknown error'
        );
        const formatted = formatUploadErrorMessage(err);
        res.status(formatted.status).json({ error: formatted.error });
      }
    }
  );

  app.post(
    '/api/certificate/send',
    (req: Request, res: Response, next: NextFunction) => {
      const originCheck = checkOriginFirewall(req);
      if (!originCheck.ok) {
        res
          .status(403)
          .json({ error: originCheck.reason || 'Blocked request origin.' });
        return;
      }

      const contentType = String(req.headers['content-type'] ?? '').toLowerCase();
      if (!contentType.includes('application/json')) {
        res
          .status(415)
          .json({ error: 'Content-Type must be application/json.' });
        return;
      }

      const ticketCheck = verifyEncryptedFirewallTicket(req, 'certificate-send');
      if (!ticketCheck.ok) {
        res.status(403).json({
          error: ticketCheck.reason || 'Firewall verification failed.',
        });
        return;
      }

      next();
    },
    express.json({ limit: '256kb' }),
    async (req: Request, res: Response) => {
      try {
        const cleanBody = stripPrototypeKeys(
          (req.body ?? {}) as Record<string, unknown>
        );
        const ip = getClientIp(req);
        const email = String(cleanBody.email ?? '').trim().toLowerCase();
        const spamCheck = checkCertificateEmailSpamLimit(ip, email);
        if (!spamCheck.allowed) {
          res.setHeader('Retry-After', String(spamCheck.retryAfterSec));
          res.status(429).json({
            error: `Certificate email limit reached. Please retry in ${spamCheck.retryAfterSec}s.`,
          });
          return;
        }

        const result = await dispatchCertificateEmail(cleanBody);
        res.json(result);
      } catch (err) {
        if (err instanceof HttpServiceError) {
          res.status(err.statusCode).json({ error: err.message });
          return;
        }
        const rawMsg =
          err instanceof Error ? err.message : 'Failed to send certificate email.';
        console.error('Certificate email error:', rawMsg);
        if (
          rawMsg.includes('535') ||
          rawMsg.includes('BadCredentials') ||
          rawMsg.includes('Username and Password not accepted')
        ) {
          res.status(500).json({
            error:
              'Gmail rejected the SMTP login. Make sure SMTP_PASS is a 16-character Google App Password (with 2-Step Verification turned on), not your regular Gmail password.',
          });
          return;
        }
        res.status(500).json({
          error:
            'Failed to send certificate email. Please verify email server settings and retry.',
        });
      }
    }
  );

  // Error handler for Multer upload limits/validation and malformed JSON
  app.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (err) {
        if (err instanceof SyntaxError) {
          res.status(400).json({ error: 'Invalid JSON request payload.' });
          return;
        }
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
