import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { consumeAuthToken } from '@/server/auth';
import { VerifyTokenSchema } from '@/server/schemas';

export async function POST(req: NextRequest) {
  const parsed = VerifyTokenSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid verification token' }, { status: 400 });
  }
  const db = getDb();
  const userId = consumeAuthToken(db, parsed.data.token, 'verify_email');
  if (!userId) {
    return NextResponse.json({ error: 'Token expired or invalid' }, { status: 400 });
  }
  db.prepare('update users set email_verified = 1, updated_at = ? where id = ?').run(new Date().toISOString(), userId);
  return NextResponse.json({ verified: true });
}
