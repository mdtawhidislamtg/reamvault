import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { UpdateDocumentSchema } from '@/server/schemas';
import { hashSecret } from '@/server/security';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'viewer');
  if (!access) return NextResponse.json({ error: 'Not found or forbidden' }, { status: 404 });

  const pages = db.prepare('select * from pages where document_id = ? order by page_index asc').all(id);
  const tags = db
    .prepare('select t.* from tags t join document_tags dt on dt.tag_id = t.id where dt.document_id = ?')
    .all(id);
  return NextResponse.json({ document: access.doc, role: access.role, pages, tags });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const parsed = UpdateDocumentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid document update' }, { status: 400 });

  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'editor');
  if (!access) return NextResponse.json({ error: 'Forbidden or not found' }, { status: 403 });

  const doc = access.doc;
  if (parsed.data.expected_version !== undefined && Number(doc.version) !== parsed.data.expected_version) {
    return NextResponse.json({ error: 'Version conflict', current_version: doc.version }, { status: 409 });
  }

  const now = new Date().toISOString();
  db.prepare(
    `update documents set
       title = ?,
       folder_id = ?,
       is_password_protected = ?,
       pdf_password_hash = ?,
       pdf_settings_json = ?,
       version = version + 1,
       updated_at = ?
     where id = ?`,
  ).run(
    parsed.data.title ?? String(doc.title),
    parsed.data.folder_id !== undefined ? parsed.data.folder_id : (doc.folder_id as string | null),
    parsed.data.is_password_protected !== undefined ? (parsed.data.is_password_protected ? 1 : 0) : Number(doc.is_password_protected),
    parsed.data.pdf_password ? hashSecret(parsed.data.pdf_password) : (doc.pdf_password_hash as string | null),
    parsed.data.pdf_settings ? JSON.stringify(parsed.data.pdf_settings) : String(doc.pdf_settings_json),
    now,
    id,
  );

  return NextResponse.json({ document: db.prepare('select * from documents where id = ?').get(id) });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'owner');
  if (!access) return NextResponse.json({ error: 'Forbidden or not found' }, { status: 403 });

  const permanent = req.nextUrl.searchParams.get('permanent') === '1';
  if (permanent) {
    db.prepare('delete from documents where id = ? and user_id = ?').run(id, auth.userId);
    return NextResponse.json({ purged: true });
  }

  const now = new Date().toISOString();
  db.prepare(
    `update documents set is_trashed = 1, trashed_at = ?, original_folder_id = folder_id, folder_id = null, updated_at = ? where id = ? and user_id = ?`,
  ).run(now, now, id, auth.userId);
  return NextResponse.json({ trashed: true });
}
