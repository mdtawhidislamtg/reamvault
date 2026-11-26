import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { attachSessionCookie, createUserSession } from '@/server/auth';
import { LoginSchema } from '@/server/schemas';
import { checkRateLimit, getClientIp, verifySecret } from '@/server/security';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many login attempts' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } });
  }

  const parsed = LoginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid credentials payload' }, { status: 400 });
  }

  const db = getDb();
  const user = db
    .prepare('select id, email, password_hash, display_name, email_verified from users where lower(email) = ?')
    .get(parsed.data.email.trim().toLowerCase()) as
    | { id: string; email: string; password_hash: string; display_name: string; email_verified: number }
    | undefined;

  if (!user || !verifySecret(parsed.data.password, user.password_hash)) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  const session = createUserSession(db, user.id);
  const res = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      email_verified: Boolean(user.email_verified),
    },
  });
  attachSessionCookie(res, session.cookieValue);
  return res;
}
