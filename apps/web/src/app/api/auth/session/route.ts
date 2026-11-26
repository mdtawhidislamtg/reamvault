import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getAuthenticatedUser } from '@/server/auth';

/**
 * Silent session check for local-first client hydration.
 * Always returns HTTP 200 so unauthenticated visits do not emit 401 console errors,
 * while strict protected endpoints (/api/me, /api/documents, etc.) still enforce 401.
 */
export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const db = getDb();
  const user = db
    .prepare(
      `select id, email, email_verified, display_name, default_email_self, storage_used_bytes, preferences_json, app_lock_enabled
       from users where id = ?`,
    )
    .get(auth.userId) as Record<string, unknown> | undefined;

  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      email_verified: Boolean(user.email_verified),
      display_name: user.display_name,
      default_email_self: user.default_email_self,
      storage_used_bytes: Number(user.storage_used_bytes || 0),
      app_lock_enabled: Boolean(user.app_lock_enabled),
      preferences: JSON.parse(String(user.preferences_json || '{}')),
    },
  });
}
