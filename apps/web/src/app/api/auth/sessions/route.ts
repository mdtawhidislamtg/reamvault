import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookie, getAuthenticatedUser } from '@/server/auth';
import { getDb } from '@/server/db';

interface SessionRow {
  id: string;
  created_at: string;
  expires_at: string;
}

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const nowIso = new Date().toISOString();
  db.prepare('delete from user_sessions where user_id = ? and expires_at <= ?').run(auth.userId, nowIso);

  const rows = db
    .prepare('select id, created_at, expires_at from user_sessions where user_id = ? order by created_at desc')
    .all(auth.userId) as unknown as SessionRow[];

  return NextResponse.json({
    current_session_id: auth.sessionId,
    sessions: rows.map((row) => ({
      ...row,
      is_current: row.id === auth.sessionId,
    })),
  });
}

export async function DELETE(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let targetId = req.nextUrl.searchParams.get('id')?.trim() || '';
  if (!targetId) {
    const body = (await req.json().catch(() => null)) as { session_id?: string } | null;
    targetId = body?.session_id?.trim() || '';
  }
  if (!targetId) {
    return NextResponse.json({ error: 'Missing session id' }, { status: 400 });
  }

  const db = getDb();
  const res = db.prepare('delete from user_sessions where id = ? and user_id = ?').run(targetId, auth.userId);
  if (Number(res.changes ?? 0) === 0) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  const isCurrent = targetId === auth.sessionId;
  const response = NextResponse.json({ ok: true, revoked_session_id: targetId, revoked_current: isCurrent });
  if (isCurrent) {
    clearSessionCookie(response, req);
  }
  return response;
}
