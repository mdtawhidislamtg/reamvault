import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { authorizeFolder, getAuthenticatedUser } from '@/server/auth';
import { CreateDocumentSchema } from '@/server/schemas';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const folderId = req.nextUrl.searchParams.get('folder_id');
  const trashed = req.nextUrl.searchParams.get('trashed') === '1' ? 1 : 0;
  const db = getDb();

  let docs: unknown[];
  if (folderId) {
    const access = authorizeFolder(db, auth.userId, folderId, 'viewer');
    if (!access) return NextResponse.json({ error: 'Forbidden or not found' }, { status: 403 });
    docs = db
      .prepare('select * from documents where folder_id = ? and is_trashed = ? order by updated_at desc')
      .all(folderId, trashed);
  } else {
    docs = db
      .prepare('select * from documents where user_id = ? and is_trashed = ? order by updated_at desc')
      .all(auth.userId, trashed);
  }
  return NextResponse.json({ documents: docs });
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = CreateDocumentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid document payload', issues: parsed.error.issues }, { status: 400 });

  const db = getDb();
  if (parsed.data.folder_id) {
    const fld = authorizeFolder(db, auth.userId, parsed.data.folder_id, 'owner');
    if (!fld) return NextResponse.json({ error: 'Folder access denied' }, { status: 403 });
  }

  const now = new Date().toISOString();
  const docId = newId('doc');
  const pages = parsed.data.pages ?? [];
  const defaultQuad = JSON.stringify([
    { x: 0.04, y: 0.04 },
    { x: 0.96, y: 0.04 },
    { x: 0.96, y: 0.96 },
    { x: 0.04, y: 0.96 },
  ]);

  db.prepare(
    `insert into documents (id, user_id, folder_id, title, doc_type, source_format, page_count, total_size_bytes, pdf_settings_json, sync_status, version, is_trashed, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 1, 0, ?, ?)`,
  ).run(
    docId,
    auth.userId,
    parsed.data.folder_id ?? null,
    parsed.data.title,
    parsed.data.doc_type ?? 'scan',
    parsed.data.source_format ?? 'image',
    pages.length,
    pages.length * 720000,
    JSON.stringify({ page_size: 'A4', orientation: 'portrait', margin_mm: 10, show_page_numbers: false }),
    now,
    now,
  );

  const insertPage = db.prepare(
    `insert into pages (id, document_id, user_id, page_index, image_data_url, raw_image_data_url, crop_quad_json, rotation_deg, filter_mode, size_bytes, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, 0, ?, 720000, ?, ?)`,
  );
  pages.forEach((p, idx) => {
    insertPage.run(newId('pg'), docId, auth.userId, idx, p.image_data_url, p.image_data_url, defaultQuad, p.filter_mode ?? 'magic_color', now, now);
  });

  const doc = db.prepare('select * from documents where id = ?').get(docId);
  const createdPages = db.prepare('select * from pages where document_id = ? order by page_index asc').all(docId);
  return NextResponse.json({ document: doc, pages: createdPages }, { status: 201 });
}
