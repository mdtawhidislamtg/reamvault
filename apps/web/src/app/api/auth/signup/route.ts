import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { attachSessionCookie, createAuthToken, createUserSession } from '@/server/auth';
import { buildVerifyEmailTemplate, sendTransactionalEmail } from '@/server/email';
import { SignupSchema } from '@/server/schemas';
import { checkRateLimit, getClientIp, hashSecret } from '@/server/security';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`signup:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many signup attempts' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } });
  }

  const parsed = SignupSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', issues: parsed.error.issues }, { status: 400 });
  }

  const db = getDb();
  const email = parsed.data.email.trim().toLowerCase();
  const existing = db.prepare('select id from users where lower(email) = ?').get(email);
  if (existing) {
    return NextResponse.json({ error: 'Account already exists' }, { status: 409 });
  }

  const now = new Date().toISOString();
  const userId = newId('usr');
  const prefs = JSON.stringify({
    wifi_only_sync: true,
    default_filter: 'magic_color',
    default_page_size: 'A4',
    default_ocr_langs: ['en'],
    naming_template: 'Scan_{YYYY-MM-DD}_{HHmmss}',
    auto_crop: true,
    auto_capture: false,
    capture_hd: true,
  });

  db.prepare(
    `insert into users (id, email, password_hash, email_verified, display_name, default_email_self, storage_used_bytes, preferences_json, app_lock_enabled, created_at, updated_at)
     values (?, ?, ?, 0, ?, ?, 0, ?, 0, ?, ?)`,
  ).run(userId, email, hashSecret(parsed.data.password), parsed.data.display_name, email, prefs, now, now);

  const rawVerifyToken = createAuthToken(db, userId, 'verify_email', 30);
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const tpl = buildVerifyEmailTemplate(`${appUrl}/login?verify=${rawVerifyToken}`);
  const mailRes = await sendTransactionalEmail(db, { userId, to: email, ...tpl });

  const session = createUserSession(db, userId);
  const res = NextResponse.json(
    {
      user: { id: userId, email, display_name: parsed.data.display_name, email_verified: false },
      email_delivery: mailRes.delivery_mode,
      verification_token_dev_preview: mailRes.delivery_mode === 'dev_outbox' ? rawVerifyToken : undefined,
    },
    { status: 201 },
  );
  attachSessionCookie(res, session.cookieValue);
  return res;
}
