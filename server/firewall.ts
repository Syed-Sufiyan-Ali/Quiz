import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export type FirewallPurpose = 'certificate-send' | 'quiz-generate';

interface RateBucketEntry {
  timestamps: number[];
}

interface FirewallTicketPayload {
  v: 1;
  purpose: FirewallPurpose;
  iat: number;
  exp: number;
  ua: string;
  nonce: string;
}

const RATE_BUCKETS = new Map<string, RateBucketEntry>();
const CERT_DEDUP_BUCKETS = new Map<string, number[]>();

// Ephemeral fallback key for local Express dev when no env secret is configured
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

export function getFirewallSecretMaterial(): string {
  return (
    process.env.FIREWALL_SECRET?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.SMTP_PASS?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    EPHEMERAL_DEV_SECRET
  );
}

function deriveAes256Key(): Buffer {
  return crypto
    .createHash('sha256')
    .update(`quizera-aes-256-gcm-firewall-v1:${getFirewallSecretMaterial()}`)
    .digest();
}

function uaHash(req: IncomingMessage): string {
  const ua = String(req.headers['user-agent'] ?? 'unknown').slice(0, 300);
  return crypto.createHash('sha256').update(ua).digest('hex').slice(0, 24);
}

export function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(',')[0].trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress ?? 'unknown').slice(0, 64);
}

export function applySecurityHeaders(
  res: ServerResponse,
  options?: { isApi?: boolean }
): void {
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
  if (options?.isApi) {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private'
    );
    res.setHeader('Pragma', 'no-cache');
  }
}

function extractHostnames(req: IncomingMessage): Set<string> {
  const allowed = new Set<string>(['localhost', '127.0.0.1', 'quizayra.vercel.app']);
  const candidates = [
    req.headers['x-forwarded-host'],
    req.headers.host,
    process.env.APP_URL,
    process.env.VERCEL_URL,
  ];
  for (const item of candidates) {
    const val = Array.isArray(item) ? item[0] : item;
    if (!val || typeof val !== 'string') continue;
    try {
      const url = val.includes('://') ? new URL(val) : new URL(`https://${val}`);
      if (url.hostname) allowed.add(url.hostname.toLowerCase());
    } catch {
      const hostOnly = val.split(':')[0].trim().toLowerCase();
      if (hostOnly) allowed.add(hostOnly);
    }
  }
  return allowed;
}

function isAllowedOriginHost(hostname: string, allowedHosts: Set<string>): boolean {
  const clean = hostname.toLowerCase();
  if (allowedHosts.has(clean)) return true;
  if (clean.endsWith('.vercel.app') || clean.endsWith('.run.app')) return true;
  return false;
}

export function checkOriginFirewall(req: IncomingMessage): {
  ok: boolean;
  reason?: string;
} {
  const fetchSite = String(req.headers['sec-fetch-site'] ?? '').toLowerCase();
  if (fetchSite === 'cross-site') {
    return { ok: false, reason: 'Blocked cross-site API request.' };
  }

  const allowedHosts = extractHostnames(req);
  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string' && originHeader.trim()) {
    try {
      const parsed = new URL(originHeader);
      if (!isAllowedOriginHost(parsed.hostname, allowedHosts)) {
        return { ok: false, reason: 'Blocked untrusted request origin.' };
      }
    } catch {
      return { ok: false, reason: 'Invalid request origin header.' };
    }
  }

  return { ok: true };
}

export function checkRateLimit(
  namespace: string,
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucketKey = `${namespace}:${key}`;

  if (RATE_BUCKETS.size > 2000) {
    for (const [k, entry] of RATE_BUCKETS.entries()) {
      const active = entry.timestamps.filter((t) => now - t < windowMs);
      if (active.length === 0) RATE_BUCKETS.delete(k);
    }
  }

  const entry = RATE_BUCKETS.get(bucketKey) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    RATE_BUCKETS.set(bucketKey, { timestamps: recent });
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  RATE_BUCKETS.set(bucketKey, { timestamps: recent });
  return { allowed: true, retryAfterSec: 0 };
}

export function checkCertificateEmailSpamLimit(
  ip: string,
  email: string
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const emailKey = `email:${email.toLowerCase()}`;
  const ipKey = `ip:${ip}`;

  if (CERT_DEDUP_BUCKETS.size > 2000) {
    for (const [k, list] of CERT_DEDUP_BUCKETS.entries()) {
      const active = list.filter((t) => now - t < windowMs);
      if (active.length === 0) CERT_DEDUP_BUCKETS.delete(k);
    }
  }

  const emailHits = (CERT_DEDUP_BUCKETS.get(emailKey) ?? []).filter(
    (t) => now - t < windowMs
  );
  if (emailHits.length >= 5) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - emailHits[0])) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  const ipHits = (CERT_DEDUP_BUCKETS.get(ipKey) ?? []).filter(
    (t) => now - t < windowMs
  );
  if (ipHits.length >= 12) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - ipHits[0])) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  emailHits.push(now);
  ipHits.push(now);
  CERT_DEDUP_BUCKETS.set(emailKey, emailHits);
  CERT_DEDUP_BUCKETS.set(ipKey, ipHits);
  return { allowed: true, retryAfterSec: 0 };
}

export function issueEncryptedFirewallTicket(
  req: IncomingMessage,
  purpose: FirewallPurpose
): string {
  const now = Date.now();
  const payload: FirewallTicketPayload = {
    v: 1,
    purpose,
    iat: now,
    exp: now + 15 * 60 * 1000,
    ua: uaHash(req),
    nonce: crypto.randomBytes(8).toString('hex'),
  };

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveAes256Key(), iv);
  cipher.setAAD(Buffer.from(`quizera:${purpose}`, 'utf8'));
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function verifyEncryptedFirewallTicket(
  req: IncomingMessage,
  expectedPurpose: FirewallPurpose
): { ok: boolean; reason?: string } {
  const rawHeader = req.headers['x-quizera-firewall'];
  const token = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!token || typeof token !== 'string') {
    return { ok: false, reason: 'Missing encrypted firewall ticket.' };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    return { ok: false, reason: 'Malformed encrypted firewall ticket.' };
  }

  try {
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
      return { ok: false, reason: 'Invalid encrypted firewall ticket format.' };
    }

    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      deriveAes256Key(),
      iv
    );
    decipher.setAAD(Buffer.from(`quizera:${expectedPurpose}`, 'utf8'));
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString('utf8');

    const parsed = JSON.parse(plaintext) as Partial<FirewallTicketPayload>;
    if (parsed.v !== 1 || parsed.purpose !== expectedPurpose) {
      return { ok: false, reason: 'Firewall ticket scope mismatch.' };
    }
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return { ok: false, reason: 'Firewall ticket expired. Refresh and retry.' };
    }

    const expectedUa = uaHash(req);
    const actualUa = String(parsed.ua ?? '');
    if (
      actualUa.length !== expectedUa.length ||
      !crypto.timingSafeEqual(
        Buffer.from(actualUa, 'utf8'),
        Buffer.from(expectedUa, 'utf8')
      )
    ) {
      return { ok: false, reason: 'Firewall client binding mismatch.' };
    }

    return { ok: true };
  } catch {
    return { ok: false, reason: 'Encrypted firewall verification failed.' };
  }
}

export function verifyFileMagicBytes(
  buffer: Buffer,
  mimeType: string,
  originalName: string
): { ok: boolean; error?: string } {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return {
      ok: false,
      error: `"${originalName}" is empty and cannot be processed.`,
    };
  }

  const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;

  if (normalizedMime === 'application/pdf') {
    const head = buffer.subarray(0, Math.min(32, buffer.length)).toString('latin1');
    if (!head.includes('%PDF-')) {
      return {
        ok: false,
        error: `"${originalName}" failed PDF signature verification.`,
      };
    }
    return { ok: true };
  }

  if (normalizedMime === 'image/png') {
    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const matches =
      buffer.length >= 8 && pngSig.every((byte, idx) => buffer[idx] === byte);
    if (!matches) {
      return {
        ok: false,
        error: `"${originalName}" failed PNG image signature verification.`,
      };
    }
    return { ok: true };
  }

  if (normalizedMime === 'image/jpeg') {
    const matches =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    if (!matches) {
      return {
        ok: false,
        error: `"${originalName}" failed JPEG image signature verification.`,
      };
    }
    return { ok: true };
  }

  return {
    ok: false,
    error: `"${originalName}" has an unsupported file signature.`,
  };
}

export function stripPrototypeKeys(
  raw: Record<string, unknown>
): Record<string, unknown> {
  const clean: Record<string, unknown> = Object.create(null);
  for (const [key, val] of Object.entries(raw)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    clean[key] = val;
  }
  return clean;
}
