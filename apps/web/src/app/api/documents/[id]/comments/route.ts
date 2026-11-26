import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { AddCommentSchema } from '@/server/schemas';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const parsed = AddCommentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid comment body' }, { status: 400 });

  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'commenter');
  if (!access) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const commentId = newId('cmt');
  const now = new Date().toISOString();
  db.prepare(
    `insert into page_comments (id, document_id, page_id, user_id, author_name, body, resolved, created_at)
     values (?, ?, ?, ?, ?, ?, 0, ?)`,
  ).run(commentId, id, parsed.data.page_id ?? null, auth.userId, auth.displayName, parsed.data.body, now);

  return NextResponse.json({ comment: db.prepare('select * from page_comments where id = ?').get(commentId) }, { status: 201 });
}
