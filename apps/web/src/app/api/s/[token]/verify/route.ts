import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { VerifyShareLinkSchema } from '@/server/schemas';
import { checkRateLimit, getClientIp, verifySecret } from '@/server/security';

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ip = getClientIp(req);
  const rl = checkRateLimit(`share_verify:${ip}:${token}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many verification attempts' }, { status: 429 });

  const parsed = VerifyShareLinkSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  const db = getDb();
  const link = db.prepare('select * from share_links where token = ?').get(token) as Record<string, unknown> | undefined;
  if (!link || Number(link.is_revoked) === 1) {
    return NextResponse.json({ error: 'Share link revoked or not found' }, { status: 404 });
  }
  if (link.expires_at && new Date(String(link.expires_at)).getTime() <= Date.now()) {
    return NextResponse.json({ error: 'Share link expired' }, { status: 410 });
  }

  if (link.password_hash) {
    if (!parsed.data.password || !verifySecret(parsed.data.password, String(link.password_hash))) {
      return NextResponse.json({ error: 'Password required or incorrect' }, { status: 401 });
    }
  }

  db.prepare('update share_links set view_count = view_count + 1 where id = ?').run(String(link.id));
  const doc = db.prepare('select id, title, doc_type, page_count, pdf_settings_json from documents where id = ?').get(String(link.document_id));
  const pages = db.prepare('select id, page_index, image_data_url, rotation_deg from pages where document_id = ? order by page_index asc').all(String(link.document_id));

  return NextResponse.json({
    document: doc,
    pages,
    access_role: link.access_role,
    download_allowed: Boolean(link.download_allowed),
  });
}
