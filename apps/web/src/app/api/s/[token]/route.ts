import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';

/**
 * Metadata lookup for public share link landing page (/s/[token]).
 * Never exposes protected document/page contents when password_hash is present.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDb();
  const link = db.prepare('select * from share_links where token = ?').get(token) as Record<string, unknown> | undefined;

  if (!link || Number(link.is_revoked) === 1) {
    return NextResponse.json({ found: false, revoked: true }, { status: 404 });
  }

  const expired = Boolean(link.expires_at && new Date(String(link.expires_at)).getTime() <= Date.now());
  if (expired) {
    return NextResponse.json({ found: true, expired: true }, { status: 410 });
  }

  const requiresPassword = Boolean(link.password_hash);
  if (requiresPassword) {
    return NextResponse.json({
      found: true,
      expired: false,
      revoked: false,
      requires_password: true,
      access_role: link.access_role,
      download_allowed: Boolean(link.download_allowed),
    });
  }

  db.prepare('update share_links set view_count = view_count + 1 where id = ?').run(String(link.id));
  const doc = db
    .prepare('select id, title, doc_type, page_count, pdf_settings_json from documents where id = ?')
    .get(String(link.document_id));
  const pages = db
    .prepare('select id, page_index, image_data_url, rotation_deg from pages where document_id = ? order by page_index asc')
    .all(String(link.document_id));

  return NextResponse.json({
    found: true,
    expired: false,
    revoked: false,
    requires_password: false,
    access_role: link.access_role,
    download_allowed: Boolean(link.download_allowed),
    document: doc,
    pages,
  });
}
