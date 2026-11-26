import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { ReorderPagesSchema, SetDocumentTagsSchema } from '@/server/schemas';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const parsed = ReorderPagesSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid reorder payload' }, { status: 400 });

  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'editor');
  if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const now = new Date().toISOString();
  const stmt = db.prepare('update pages set page_index = ?, updated_at = ? where id = ? and document_id = ?');
  parsed.data.ordered_page_ids.forEach((pid, idx) => stmt.run(idx, now, pid, id));
  db.prepare('update documents set version = version + 1, updated_at = ? where id = ?').run(now, id);

  const pages = db.prepare('select * from pages where document_id = ? order by page_index asc').all(id);
  return NextResponse.json({ pages });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const parsed = SetDocumentTagsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid tag ids' }, { status: 400 });

  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'editor');
  if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  db.prepare('delete from document_tags where document_id = ?').run(id);
  const insert = db.prepare('insert or ignore into document_tags (document_id, tag_id, user_id) values (?, ?, ?)');
  for (const tid of parsed.data.tag_ids) {
    const ownsTag = db.prepare('select id from tags where id = ? and user_id = ?').get(tid, auth.userId);
    if (ownsTag) insert.run(id, tid, auth.userId);
  }
  return NextResponse.json({ tag_ids: parsed.data.tag_ids });
}
