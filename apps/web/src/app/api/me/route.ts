import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { clearSessionCookie, getAuthenticatedUser } from '@/server/auth';
import { deleteUserUploadedFiles } from '@/server/jobs';
import { UpdateMeSchema } from '@/server/schemas';
import { hashSecret } from '@/server/security';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const user = db
    .prepare(
      `select id, email, email_verified, display_name, default_email_self, storage_used_bytes, preferences_json, app_lock_enabled, created_at, updated_at
       from users where id = ?`,
    )
    .get(auth.userId) as Record<string, unknown> | undefined;

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
  return NextResponse.json({
    user: {
      ...user,
      email_verified: Boolean(user.email_verified),
      app_lock_enabled: Boolean(user.app_lock_enabled),
      preferences: JSON.parse(String(user.preferences_json || '{}')),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = UpdateMeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input', issues: parsed.error.issues }, { status: 400 });

  const db = getDb();
  const current = db.prepare('select * from users where id = ?').get(auth.userId) as
    | {
        display_name: string;
        default_email_self: string | null;
        app_lock_enabled: number;
        app_lock_pin_hash: string | null;
        preferences_json: string;
      }
    | undefined;
  if (!current) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const mergedPrefs = {
    ...JSON.parse(current.preferences_json || '{}'),
    ...(parsed.data.preferences ?? {}),
  };

  db.prepare(
    `update users set
       display_name = ?,
       default_email_self = ?,
       app_lock_enabled = ?,
       app_lock_pin_hash = ?,
       preferences_json = ?,
       updated_at = ?
     where id = ?`,
  ).run(
    parsed.data.display_name ?? current.display_name,
    parsed.data.default_email_self ?? current.default_email_self,
    parsed.data.app_lock_enabled !== undefined ? (parsed.data.app_lock_enabled ? 1 : 0) : current.app_lock_enabled,
    parsed.data.app_lock_pin ? hashSecret(parsed.data.app_lock_pin) : current.app_lock_pin_hash,
    JSON.stringify(mergedPrefs),
    new Date().toISOString(),
    auth.userId,
  );

  return GET(req);
}

/** Account deletion that actually cascades database records and deletes uploaded storage blobs. */
export async function DELETE(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  deleteUserUploadedFiles(db, auth.userId);
  db.prepare('delete from users where id = ?').run(auth.userId);

  const res = NextResponse.json({ deleted_account: true });
  clearSessionCookie(res);
  return res;
}
