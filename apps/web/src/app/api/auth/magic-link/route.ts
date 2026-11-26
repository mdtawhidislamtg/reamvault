import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { attachSessionCookie, consumeAuthToken, createAuthToken, createUserSession } from '@/server/auth';
import { buildMagicLinkTemplate, sendTransactionalEmail } from '@/server/email';
import { MagicLinkRequestSchema } from '@/server/schemas';
import { checkRateLimit, getClientIp } from '@/server/security';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`magic:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many magic-link requests' }, { status: 429 });
  }

  const parsed = MagicLinkRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const db = getDb();
  if (parsed.data.token) {
    const userId = consumeAuthToken(db, parsed.data.token, 'magic_link');
    if (!userId) return NextResponse.json({ error: 'Invalid or expired magic link' }, { status: 401 });
    db.prepare('update users set email_verified = 1, updated_at = ? where id = ?').run(new Date().toISOString(), userId);
    const session = createUserSession(db, userId);
    const res = NextResponse.json({ authenticated: true });
    attachSessionCookie(res, session.cookieValue);
    return res;
  }

  const user = db.prepare('select id, email from users where lower(email) = ?').get(parsed.data.email.trim().toLowerCase()) as
    | { id: string; email: string }
    | undefined;

  if (user) {
    const raw = createAuthToken(db, user.id, 'magic_link', 30);
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const tpl = buildMagicLinkTemplate(`${appUrl}/login?magic=${raw}`);
    const mailRes = await sendTransactionalEmail(db, { userId: user.id, to: user.email, ...tpl });
    return NextResponse.json({
      sent: true,
      magic_token_dev_preview: mailRes.delivery_mode === 'dev_outbox' ? raw : undefined,
    });
  }

  return NextResponse.json({ sent: true });
}
