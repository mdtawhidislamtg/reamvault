import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { clearSessionCookie, getAuthenticatedUser } from '@/server/auth';

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  const info = db.prepare('delete from user_sessions where user_id = ?').run(auth.userId);
  const res = NextResponse.json({ revoked_sessions: Number(info.changes ?? 0) });
  clearSessionCookie(res);
  return res;
}
