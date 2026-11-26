import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { consumeAuthToken, createAuthToken } from '@/server/auth';
import { buildResetPasswordTemplate, sendTransactionalEmail } from '@/server/email';
import { ResetPasswordSchema } from '@/server/schemas';
import { checkRateLimit, getClientIp, hashSecret } from '@/server/security';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`reset:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });

  const parsed = ResetPasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  const db = getDb();
  if (parsed.data.token && parsed.data.new_password) {
    const userId = consumeAuthToken(db, parsed.data.token, 'password_reset');
    if (!userId) return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 });
    db.prepare('update users set password_hash = ?, updated_at = ? where id = ?').run(
      hashSecret(parsed.data.new_password),
      new Date().toISOString(),
      userId,
    );
    // Revoke all existing sessions on password reset
    db.prepare('delete from user_sessions where user_id = ?').run(userId);
    return NextResponse.json({ reset: true });
  }

  if (parsed.data.email) {
    const user = db.prepare('select id, email from users where lower(email) = ?').get(parsed.data.email.trim().toLowerCase()) as
      | { id: string; email: string }
      | undefined;
    if (user) {
      const raw = createAuthToken(db, user.id, 'password_reset', 30);
      const appUrl = process.env.APP_URL || 'http://localhost:3000';
      const tpl = buildResetPasswordTemplate(`${appUrl}/login?reset=${raw}`);
      const mailRes = await sendTransactionalEmail(db, { userId: user.id, to: user.email, ...tpl });
      return NextResponse.json({
        sent: true,
        reset_token_dev_preview: mailRes.delivery_mode === 'dev_outbox' ? raw : undefined,
      });
    }
    return NextResponse.json({ sent: true });
  }

  return NextResponse.json({ error: 'Provide email or token + new_password' }, { status: 400 });
}
