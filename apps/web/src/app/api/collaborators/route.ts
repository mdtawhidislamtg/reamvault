import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { authorizeDocument, authorizeFolder, getAuthenticatedUser } from '@/server/auth';
import { buildCollaboratorInviteTemplate, sendTransactionalEmail } from '@/server/email';
import { InviteCollaboratorSchema } from '@/server/schemas';
import { checkRateLimit } from '@/server/security';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const memberships = db
    .prepare(
      `select sm.*, d.title as document_title, f.name as folder_name
       from shared_members sm
       left join documents d on d.id = sm.document_id
       left join folders f on f.id = sm.folder_id
       where (sm.member_user_id = ? or lower(sm.invited_email) = lower(?)) and sm.status <> 'revoked'`,
    )
    .all(auth.userId, auth.email);

  return NextResponse.json({ shared_with_me: memberships });
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = checkRateLimit(`invite:${auth.userId}`, 30, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: 'Invite rate limit exceeded' }, { status: 429 });

  const parsed = InviteCollaboratorSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid invite payload' }, { status: 400 });

  const db = getDb();
  let resourceTitle = 'Shared Resource';
  if (parsed.data.resource_type === 'document') {
    const access = authorizeDocument(db, auth.userId, parsed.data.resource_id, 'owner');
    if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    resourceTitle = String(access.doc.title);
  } else {
    const access = authorizeFolder(db, auth.userId, parsed.data.resource_id, 'owner');
    if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    resourceTitle = String(access.folder.name);
  }

  const invitedEmail = parsed.data.invited_email.trim().toLowerCase();
  const targetUser = db.prepare('select id from users where lower(email) = ?').get(invitedEmail) as { id: string } | undefined;

  const id = newId('mem');
  const now = new Date().toISOString();
  db.prepare(
    `insert into shared_members (id, resource_type, document_id, folder_id, user_id, member_user_id, invited_email, role, status, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    parsed.data.resource_type,
    parsed.data.resource_type === 'document' ? parsed.data.resource_id : null,
    parsed.data.resource_type === 'folder' ? parsed.data.resource_id : null,
    auth.userId,
    targetUser?.id ?? null,
    invitedEmail,
    parsed.data.role,
    targetUser ? 'accepted' : 'pending',
    now,
  );

  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const tpl = buildCollaboratorInviteTemplate(auth.displayName, resourceTitle, parsed.data.role, appUrl);
  await sendTransactionalEmail(db, { userId: auth.userId, to: invitedEmail, ...tpl });

  return NextResponse.json({ member: db.prepare('select * from shared_members where id = ?').get(id) }, { status: 201 });
}
