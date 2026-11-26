import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { authorizeFolder, getAuthenticatedUser } from '@/server/auth';
import { CreateFolderSchema, UpdateFolderSchema } from '@/server/schemas';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const rows = db
    .prepare('select * from folders where user_id = ? and is_trashed = 0 order by updated_at desc')
    .all(auth.userId);
  return NextResponse.json({ folders: rows });
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = CreateFolderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid folder payload' }, { status: 400 });

  const db = getDb();
  if (parsed.data.parent_id) {
    const parent = authorizeFolder(db, auth.userId, parsed.data.parent_id, 'owner');
    if (!parent) return NextResponse.json({ error: 'Parent folder not found' }, { status: 404 });
  }

  const now = new Date().toISOString();
  const id = newId('fld');
  db.prepare(
    `insert into folders (id, user_id, parent_id, original_parent_id, name, is_locked, is_trashed, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
  ).run(id, auth.userId, parsed.data.parent_id ?? null, parsed.data.parent_id ?? null, parsed.data.name, parsed.data.is_locked ? 1 : 0, now, now);

  const folder = db.prepare('select * from folders where id = ?').get(id);
  return NextResponse.json({ folder }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing folder id' }, { status: 400 });

  const parsed = UpdateFolderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid folder update' }, { status: 400 });

  const db = getDb();
  const access = authorizeFolder(db, auth.userId, id, 'owner');
  if (!access) return NextResponse.json({ error: 'Forbidden or not found' }, { status: 403 });

  const f = access.folder;
  db.prepare(`update folders set name = ?, parent_id = ?, is_locked = ?, updated_at = ? where id = ? and user_id = ?`).run(
    parsed.data.name ?? String(f.name),
    parsed.data.parent_id !== undefined ? parsed.data.parent_id : (f.parent_id as string | null),
    parsed.data.is_locked !== undefined ? (parsed.data.is_locked ? 1 : 0) : Number(f.is_locked),
    new Date().toISOString(),
    id,
    auth.userId,
  );
  return NextResponse.json({ folder: db.prepare('select * from folders where id = ?').get(id) });
}

export async function DELETE(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing folder id' }, { status: 400 });

  const db = getDb();
  const access = authorizeFolder(db, auth.userId, id, 'owner');
  if (!access) return NextResponse.json({ error: 'Forbidden or not found' }, { status: 403 });

  db.prepare(`update folders set is_trashed = 1, trashed_at = ?, updated_at = ? where id = ? and user_id = ?`).run(
    new Date().toISOString(),
    new Date().toISOString(),
    id,
    auth.userId,
  );
  return NextResponse.json({ trashed: true });
}
