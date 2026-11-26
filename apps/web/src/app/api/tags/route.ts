import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { getAuthenticatedUser } from '@/server/auth';
import { CreateTagSchema } from '@/server/schemas';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getDb();
  return NextResponse.json({ tags: db.prepare('select * from tags where user_id = ? order by name asc').all(auth.userId) });
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = CreateTagSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid tag payload' }, { status: 400 });

  const db = getDb();
  const existing = db.prepare('select * from tags where user_id = ? and lower(name) = lower(?)').get(auth.userId, parsed.data.name);
  if (existing) return NextResponse.json({ tag: existing });

  const id = newId('tag');
  db.prepare('insert into tags (id, user_id, name, color_hex, created_at) values (?, ?, ?, ?, ?)').run(
    id,
    auth.userId,
    parsed.data.name,
    parsed.data.color_hex ?? '#2f5bea',
    new Date().toISOString(),
  );
  return NextResponse.json({ tag: db.prepare('select * from tags where id = ?').get(id) }, { status: 201 });
}
