import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/server/db';
import { getAuthenticatedUser } from '@/server/auth';

const TrashActionSchema = z.object({
  document_ids: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = TrashActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid restore payload' }, { status: 400 });

  const db = getDb();
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `update documents set is_trashed = 0, trashed_at = null, folder_id = original_folder_id, updated_at = ? where id = ? and user_id = ?`,
  );
  let restored = 0;
  for (const id of parsed.data.document_ids) {
    restored += Number(stmt.run(now, id, auth.userId).changes ?? 0);
  }
  return NextResponse.json({ restored });
}

export async function DELETE(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = TrashActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid purge payload' }, { status: 400 });

  const db = getDb();
  const stmt = db.prepare('delete from documents where id = ? and user_id = ? and is_trashed = 1');
  let purged = 0;
  for (const id of parsed.data.document_ids) {
    purged += Number(stmt.run(id, auth.userId).changes ?? 0);
  }
  return NextResponse.json({ purged });
}
