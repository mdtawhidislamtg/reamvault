import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { SyncPushSchema } from '@/server/schemas';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const since = req.nextUrl.searchParams.get('since') || '1970-01-01T00:00:00.000Z';
  const db = getDb();
  const docs = db.prepare('select * from documents where user_id = ? and updated_at > ?').all(auth.userId, since);
  const folders = db.prepare('select * from folders where user_id = ? and updated_at > ?').all(auth.userId, since);
  return NextResponse.json({ documents: docs, folders, cursor: new Date().toISOString() });
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = SyncPushSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid sync batch' }, { status: 400 });

  const db = getDb();
  const applied: string[] = [];
  const conflicts: Array<{ client_op_id: string; entity_id: string; server_version: number }> = [];
  const now = new Date().toISOString();

  for (const op of parsed.data.operations) {
    const replay = db
      .prepare('select id from sync_operations where user_id = ? and device_id = ? and client_op_id = ?')
      .get(auth.userId, parsed.data.device_id, op.client_op_id);
    if (replay) {
      applied.push(op.client_op_id);
      continue;
    }

    let state: 'synced' | 'conflict' = 'synced';
    if (op.entity_type === 'document') {
      const access = authorizeDocument(db, auth.userId, op.entity_id, 'editor');
      if (access && Number(access.doc.version) > op.base_version) {
        state = 'conflict';
        conflicts.push({ client_op_id: op.client_op_id, entity_id: op.entity_id, server_version: Number(access.doc.version) });
      }
    }

    db.prepare(
      `insert into sync_operations (id, user_id, device_id, client_op_id, entity_type, entity_id, operation, base_version, state, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(newId('sync'), auth.userId, parsed.data.device_id, op.client_op_id, op.entity_type, op.entity_id, op.operation, op.base_version, state, now);

    if (state === 'synced') applied.push(op.client_op_id);
  }

  return NextResponse.json({ applied, conflicts });
}
