import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getAuthenticatedUser } from '@/server/auth';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase();
  const docType = req.nextUrl.searchParams.get('doc_type');
  const db = getDb();
  const like = `%${q}%`;

  const rows = db
    .prepare(
      `select distinct d.*
       from documents d
       left join ocr_results o on o.document_id = d.id
       left join document_tags dt on dt.document_id = d.id
       left join tags t on t.id = dt.tag_id
       where d.user_id = ?
         and d.is_trashed = 0
         and (? is null or d.doc_type = ?)
         and (? = '' or lower(d.title) like ? or lower(coalesce(o.raw_text, '')) like ? or lower(coalesce(t.name, '')) like ?)
       order by d.updated_at desc`,
    )
    .all(auth.userId, docType, docType, q, like, like, like);

  return NextResponse.json({ documents: rows });
}
