import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { clearSessionCookie, getAuthenticatedUser } from '@/server/auth';

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (auth) {
    const db = getDb();
    db.prepare('delete from user_sessions where id = ?').run(auth.sessionId);
  }
  const res = NextResponse.json({ logged_out: true });
  clearSessionCookie(res);
  return res;
}
