import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

type FirewallPurpose = 'certificate-send' | 'quiz-generate';

interface VercelRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

const RATE_BUCKETS = new Map<string, number[]>();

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

function checkRateLimit(ip: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (RATE_BUCKETS.size > 2000) {
    for (const [k, list] of RATE_BUCKETS.entries()) {
      if (list.every((t) => now - t >= windowMs)) RATE_BUCKETS.delete(k);
    }
  }
  const recent = (RATE_BUCKETS.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    RATE_BUCKETS.set(ip, recent);
    return false;
  }
  recent.push(now);
  RATE_BUCKETS.set(ip, recent);
  return true;
}

function checkOriginFirewall(req: IncomingMessage): boolean {
  const fetchSite = String(req.headers['sec-fetch-site'] ?? '').toLowerCase();
  if (fetchSite === 'cross-site') return false;

  const originHeader = req.headers.origin;
  if (typeof originHeader !== 'string' || !originHeader.trim()) return true;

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
    return (
      allowed.has(originHost) ||
      originHost.endsWith('.vercel.app') ||
      originHost.endsWith('.run.app')
    );
  } catch {
    return false;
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

export default async function handler(
  req: VercelRequest,
  res: ServerResponse
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!checkOriginFirewall(req)) {
    sendJson(res, 403, { error: 'Blocked cross-origin security request.' });
    return;
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip, 45, 5 * 60 * 1000)) {
    res.setHeader('Retry-After', '60');
    sendJson(res, 429, { error: 'Too many security handshake requests. Please wait a minute.' });
    return;
  }

  let purposeRaw = '';
  if (req.query?.purpose) {
    purposeRaw = Array.isArray(req.query.purpose)
      ? req.query.purpose[0]
      : req.query.purpose;
  } else if (req.url) {
    try {
      const u = new URL(req.url, 'http://localhost');
      purposeRaw = u.searchParams.get('purpose') ?? '';
    } catch {
      purposeRaw = '';
    }
  }

  if (purposeRaw !== 'certificate-send' && purposeRaw !== 'quiz-generate') {
    sendJson(res, 400, { error: 'Invalid firewall ticket scope.' });
    return;
  }

  const purpose: FirewallPurpose = purposeRaw;
  const secret = getSecretMaterial();
  if (!secret) {
    sendJson(res, 200, { mode: 'origin-only', ticket: null });
    return;
  }

  const key = crypto
    .createHash('sha256')
    .update(`quizera-aes-256-gcm-firewall-v1:${secret}`)
    .digest();
  const ua = String(req.headers['user-agent'] ?? 'unknown').slice(0, 300);
  const uaHash = crypto.createHash('sha256').update(ua).digest('hex').slice(0, 24);
  const now = Date.now();
  const payload = {
    v: 1,
    purpose,
    iat: now,
    exp: now + 15 * 60 * 1000,
    ua: uaHash,
    nonce: crypto.randomBytes(8).toString('hex'),
  };

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(`quizera:${purpose}`, 'utf8'));
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  const ticket = `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;

  sendJson(res, 200, { mode: 'aes-256-gcm', ticket });
}
