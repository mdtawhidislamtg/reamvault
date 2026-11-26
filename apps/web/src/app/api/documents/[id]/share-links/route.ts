import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { CreateShareLinkSchema } from '@/server/schemas';
import { hashSecret } from '@/server/security';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const parsed = CreateShareLinkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid share link options' }, { status: 400 });

  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'owner');
  if (!access) return NextResponse.json({ error: 'Forbidden or document not found' }, { status: 403 });

  const linkId = newId('lnk');
  const token = crypto.randomBytes(16).toString('hex');
  const pwdHash = parsed.data.password ? hashSecret(parsed.data.password) : null;
  const now = new Date().toISOString();

  db.prepare(
    `insert into share_links (id, document_id, user_id, token, access_role, password_hash, expires_at, is_revoked, download_allowed, view_count, created_at)
     values (?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?)`,
  ).run(
    linkId,
    id,
    auth.userId,
    token,
    parsed.data.access_role,
    pwdHash,
    parsed.data.expires_at ?? null,
    parsed.data.download_allowed ? 1 : 0,
    now,
  );

  return NextResponse.json(
    {
      share_link: {
        id: linkId,
        document_id: id,
        token,
        access_role: parsed.data.access_role,
        expires_at: parsed.data.expires_at ?? null,
        download_allowed: parsed.data.download_allowed,
        has_password: Boolean(pwdHash),
      },
    },
    { status: 201 },
  );
}
