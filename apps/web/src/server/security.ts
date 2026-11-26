import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';

const FALLBACK_DEV_SECRET = 'dev-only-ephemeral-session-key-change-in-env-local';

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || FALLBACK_DEV_SECRET;
}

function getEncryptionKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY || getSessionSecret();
  return crypto.createHash('sha256').update(raw).digest();
}

/** Hash passwords or PINs with per-record random 16-byte salt using scrypt. */
export function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/** Constant-time verification of scrypt password/PIN hash. */
export function verifySecret(plain: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(plain, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/** Encrypt third-party OAuth tokens at rest with AES-256-GCM. */
export function encryptAtRest(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${tag.toString('hex')}.${encrypted.toString('hex')}`;
}

/** Decrypt AES-256-GCM ciphertext stored in cloud_connectors. */
export function decryptAtRest(ciphertext: string): string {
  const [ivHex, tagHex, dataHex] = ciphertext.split('.');
  if (!ivHex || !tagHex || !dataHex) throw new Error('Invalid ciphertext format');
  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const plain = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
  return plain.toString('utf8');
}

/** Sign an opaque session ID with HMAC-SHA256 for HttpOnly cookie transport. */
export function signSessionCookie(sessionId: string): string {
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(sessionId).digest('hex');
  return `${sessionId}.${sig}`;
}

/** Verify HMAC-SHA256 cookie token and return sessionId if valid. */
export function verifySessionCookie(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [sessionId, sig] = token.split('.');
  if (!sessionId || !sig) return null;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(sessionId).digest('hex');
  const actualBuf = Buffer.from(sig, 'hex');
  const expectedBuf = Buffer.from(expected, 'hex');
  if (actualBuf.length !== expectedBuf.length) return null;
  return crypto.timingSafeEqual(actualBuf, expectedBuf) ? sessionId : null;
}

/** Verify HMAC-SHA256 webhook signature header (`sha256=<hex>`). */
export function verifyWebhookSignature(rawBody: string, headerSig: string | null, secret: string): boolean {
  if (!headerSig || !secret) return false;
  const normalized = headerSig.replace(/^sha256=/, '');
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(normalized, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Sliding-window in-memory rate limiter (swappable for Redis in multi-instance deployments).
const rateStore = new Map<string, number[]>();

export function checkRateLimit(bucketKey: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const hits = (rateStore.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
  if (hits.length >= limit) {
    const oldest = hits[0] ?? now;
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)) };
  }
  hits.push(now);
  rateStore.set(bucketKey, hits);
  return { allowed: true, retryAfterSec: 0 };
}

export function clearRateLimitsForTest(): void {
  rateStore.clear();
}

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

export const SESSION_COOKIE_NAME = 'docscanner_session';
