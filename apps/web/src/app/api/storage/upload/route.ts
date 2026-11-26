import { NextRequest, NextResponse } from 'next/server';
import { getDb, newId } from '@/server/db';
import { getAuthenticatedUser } from '@/server/auth';
import { readLocalObject, saveLocalObject } from '@/server/jobs';

const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
]);
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB PDF recommendation; Office enforced at 40 MB

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Missing file upload' }, { status: 400 });

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json({ error: `Unsupported content type: ${file.type}` }, { status: 415 });
  }
  const isOffice = file.type.includes('officedocument');
  const limit = isOffice ? 40 * 1024 * 1024 : MAX_UPLOAD_BYTES;
  if (file.size <= 0 || file.size > limit) {
    return NextResponse.json({ error: `File size exceeds limit (${Math.round(limit / 1024 / 1024)} MB)` }, { status: 413 });
  }

  const db = getDb();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const ownerPrefix = auth?.userId ?? 'anon-ephemeral';
  const objectKey = `${ownerPrefix}/${newId('obj')}_${safeName}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  saveLocalObject(auth?.userId ?? null, objectKey, safeName, file.type, bytes, !auth, db);

  return NextResponse.json({ object_key: objectKey, filename: safeName, size_bytes: file.size }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const key = req.nextUrl.searchParams.get('key');
  if (!key) return NextResponse.json({ error: 'Missing object key' }, { status: 400 });

  const db = getDb();
  const meta = db.prepare('select * from uploaded_files where object_key = ?').get(key) as
    | { object_key: string; user_id: string | null; filename: string; mime_type: string }
    | undefined;

  if (!meta || meta.user_id !== auth.userId) {
    return NextResponse.json({ error: 'Forbidden or not found' }, { status: 403 });
  }

  const bytes = readLocalObject(key);
  if (!bytes) return NextResponse.json({ error: 'Blob missing' }, { status: 404 });

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': meta.mime_type,
      'Content-Disposition': `attachment; filename="${meta.filename}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
