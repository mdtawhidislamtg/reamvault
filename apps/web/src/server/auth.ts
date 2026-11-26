import crypto from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import { getDb, newId } from './db';
import { SESSION_COOKIE_NAME, signSessionCookie, verifySessionCookie } from './security';

export interface AuthSession {
  userId: string;
  email: string;
  displayName: string;
  sessionId: string;
}

export type RequiredRole = 'viewer' | 'commenter' | 'editor' | 'owner';
const ROLE_RANK: Record<RequiredRole, number> = { viewer: 1, commenter: 2, editor: 3, owner: 4 };

export function createUserSession(db: DatabaseSync, userId: string): { sessionId: string; cookieValue: string; expiresAt: string } {
  const sessionId = newId('sess');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(`insert into user_sessions (id, user_id, expires_at, created_at) values (?, ?, ?, ?)`).run(
    sessionId,
    userId,
    expiresAt,
    now.toISOString(),
  );
  return { sessionId, cookieValue: signSessionCookie(sessionId), expiresAt };
}

function isSecureOrigin(req?: NextRequest): boolean {
  if (req) {
    const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '');
    if (proto === 'https') return true;
  }
  return (process.env.APP_URL || '').startsWith('https://');
}

export function attachSessionCookie(res: NextResponse, cookieValue: string, req?: NextRequest): void {
  res.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureOrigin(req),
    path: '/',
    maxAge: 14 * 24 * 60 * 60,
  });
}

export function clearSessionCookie(res: NextResponse, req?: NextRequest): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureOrigin(req),
    path: '/',
    maxAge: 0,
  });
}

export function getAuthenticatedUser(req: NextRequest): AuthSession | null {
  const cookieVal = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authHeader = req.headers.get('authorization');
  const bearerVal = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const sessionId = verifySessionCookie(cookieVal ?? bearerVal);
  if (!sessionId) return null;

  const db = getDb();
  const row = db
    .prepare(
      `select s.id as session_id, s.expires_at, u.id as user_id, u.email, u.display_name
       from user_sessions s
       join users u on u.id = s.user_id
       where s.id = ?`,
    )
    .get(sessionId) as { session_id: string; expires_at: string; user_id: string; email: string; display_name: string } | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('delete from user_sessions where id = ?').run(sessionId);
    return null;
  }
  return {
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    sessionId: row.session_id,
  };
}

export function createAuthToken(
  db: DatabaseSync,
  userId: string,
  purpose: 'verify_email' | 'password_reset' | 'magic_link',
  ttlMinutes = 30,
): string {
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000).toISOString();
  db.prepare(
    `insert into auth_tokens (id, user_id, token_hash, purpose, expires_at, created_at) values (?, ?, ?, ?, ?, ?)`,
  ).run(newId('tok'), userId, tokenHash, purpose, expiresAt, now.toISOString());
  return rawToken;
}

export function consumeAuthToken(
  db: DatabaseSync,
  rawToken: string,
  purpose: 'verify_email' | 'password_reset' | 'magic_link',
): string | null {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const row = db
    .prepare(`select id, user_id, expires_at, used_at from auth_tokens where token_hash = ? and purpose = ?`)
    .get(tokenHash, purpose) as { id: string; user_id: string; expires_at: string; used_at: string | null } | undefined;
  if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) return null;
  db.prepare(`update auth_tokens set used_at = ? where id = ?`).run(new Date().toISOString(), row.id);
  return row.user_id;
}

/** Canonical document authorization helper: answers "can this user perform `required` on `docId`?" */
export function authorizeDocument(
  db: DatabaseSync,
  userId: string,
  docId: string,
  required: RequiredRole,
): { doc: Record<string, SQLOutputValue>; role: RequiredRole } | null {
  const doc = db.prepare('select * from documents where id = ?').get(docId) as Record<string, SQLOutputValue> | undefined;
  if (!doc) return null;
  if (doc.user_id === userId) return { doc, role: 'owner' };

  const member = db
    .prepare(
      `select role from shared_members
       where status = 'accepted'
         and member_user_id = ?
         and ((resource_type = 'document' and document_id = ?) or (resource_type = 'folder' and folder_id = ?))
       limit 1`,
    )
    .get(userId, docId, doc.folder_id ?? null) as { role: RequiredRole } | undefined;

  if (!member) return null;
  return ROLE_RANK[member.role] >= ROLE_RANK[required] ? { doc, role: member.role } : null;
}

/** Canonical folder authorization helper. */
export function authorizeFolder(
  db: DatabaseSync,
  userId: string,
  folderId: string,
  required: RequiredRole,
): { folder: Record<string, SQLOutputValue>; role: RequiredRole } | null {
  const folder = db.prepare('select * from folders where id = ?').get(folderId) as Record<string, SQLOutputValue> | undefined;
  if (!folder) return null;
  if (folder.user_id === userId) return { folder, role: 'owner' };

  const member = db
    .prepare(
      `select role from shared_members
       where status = 'accepted' and resource_type = 'folder' and folder_id = ? and member_user_id = ?
       limit 1`,
    )
    .get(folderId, userId) as { role: RequiredRole } | undefined;

  if (!member) return null;
  return ROLE_RANK[member.role] >= ROLE_RANK[required] ? { folder, role: member.role } : null;
}
