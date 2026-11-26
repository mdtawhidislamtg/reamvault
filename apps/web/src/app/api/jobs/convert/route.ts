import { NextRequest, NextResponse } from 'next/server';
import { buildCleanPdfBytes } from '@docscanner/shared';
import { getDb, newId } from '@/server/db';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { runWorkerWithRetries, saveLocalObject } from '@/server/jobs';
import { ConvertJobSchema } from '@/server/schemas';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const jobs = db.prepare('select * from conversion_jobs where user_id = ? order by created_at desc limit 50').all(auth.userId);
  return NextResponse.json({ jobs });
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = ConvertJobSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid job payload', issues: parsed.error.issues }, { status: 400 });

  const db = getDb();
  const idemKey = parsed.data.idempotency_key || req.headers.get('idempotency-key');
  if (idemKey) {
    const existing = db
      .prepare('select * from conversion_jobs where user_id = ? and idempotency_key = ?')
      .get(auth.userId, idemKey);
    if (existing) return NextResponse.json({ job: existing, idempotent_replay: true });
  }

  const targetDocIds = parsed.data.document_ids?.length
    ? parsed.data.document_ids
    : parsed.data.document_id
      ? [parsed.data.document_id]
      : [];

  let docTitle = 'DocScanner_Output';
  const ocrParagraphs: string[] = [];
  for (const did of targetDocIds) {
    const access = authorizeDocument(db, auth.userId, did, 'viewer');
    if (!access) return NextResponse.json({ error: 'Forbidden document reference' }, { status: 403 });
    docTitle = String(access.doc.title);
    const ocrs = db.prepare('select raw_text from ocr_results where document_id = ?').all(did) as Array<{ raw_text: string }>;
    ocrs.forEach((o) => ocrParagraphs.push(...o.raw_text.split('\n')));
  }

  const jobId = newId('job');
  const now = new Date().toISOString();
  const jt = parsed.data.job_type;
  const outExt = jt.endsWith('word')
    ? 'docx'
    : jt.endsWith('excel')
      ? 'xlsx'
      : jt === 'pdf_to_jpg'
        ? 'zip'
        : jt === 'pdf_to_long_image'
          ? 'png'
          : jt.endsWith('txt')
            ? 'txt'
            : jt.endsWith('md')
              ? 'md'
              : 'pdf';
  const outFilename = `${docTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}_${jt}.${outExt}`;

  db.prepare(
    `insert into conversion_jobs (id, user_id, document_id, idempotency_key, job_type, input_summary, status, output_filename, output_format, created_at)
     values (?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?)`,
  ).run(jobId, auth.userId, targetDocIds[0] ?? null, idemKey ?? null, jt, docTitle, outFilename, outExt, now);

  let outputBytes: Uint8Array;
  const basePdf = Buffer.from(
    buildCleanPdfBytes(
      [{ title: docTitle, lines: ocrParagraphs.length ? ocrParagraphs : ['Generated cleanly by DocScanner Suite.'] }],
      { page_size: 'A4', orientation: 'portrait', margin_mm: 10, show_page_numbers: true },
      docTitle,
    ),
  );

  if (outExt === 'docx') {
    const res = await runWorkerWithRetries(db, jobId, auth.userId, 'docx', {
      title: docTitle,
      paragraphs: ocrParagraphs.length ? ocrParagraphs : ['Exported cleanly by DocScanner Worker.'],
    });
    outputBytes = Buffer.from(res.base64, 'base64');
  } else if (outExt === 'xlsx') {
    const rows = (ocrParagraphs.length ? ocrParagraphs : ['Sample Row']).map((line) => line.split(/[:|]/).map((s) => s.trim()));
    const res = await runWorkerWithRetries(db, jobId, auth.userId, 'xlsx', { sheet: 'Extracted', rows });
    outputBytes = Buffer.from(res.base64, 'base64');
  } else if (jt === 'pdf_to_jpg') {
    const res = await runWorkerWithRetries(db, jobId, auth.userId, 'pdf_to_jpg_zip', { pdf_base64: basePdf.toString('base64') });
    outputBytes = Buffer.from(res.base64, 'base64');
  } else if (jt === 'pdf_to_long_image') {
    const res = await runWorkerWithRetries(db, jobId, auth.userId, 'pdf_to_long_image', { pdf_base64: basePdf.toString('base64') });
    outputBytes = Buffer.from(res.base64, 'base64');
  } else if (outExt === 'pdf') {
    if (jt === 'compress_pdf') {
      const res = await runWorkerWithRetries(db, jobId, auth.userId, 'compress_pdf', {
        pdf_base64: basePdf.toString('base64'),
        preset: String(parsed.data.options?.preset ?? 'balanced'),
      });
      outputBytes = Buffer.from(res.base64, 'base64');
    } else if (jt === 'pdf_protect' && typeof parsed.data.options?.password === 'string') {
      const res = await runWorkerWithRetries(db, jobId, auth.userId, 'encrypt_pdf', {
        pdf_base64: basePdf.toString('base64'),
        password: parsed.data.options.password,
      });
      outputBytes = Buffer.from(res.base64, 'base64');
    } else if (jt === 'merge_pdf') {
      const res = await runWorkerWithRetries(db, jobId, auth.userId, 'merge_pdf', {
        pdfs_base64: [basePdf.toString('base64')],
      });
      outputBytes = Buffer.from(res.base64, 'base64');
    } else if (jt === 'office_to_pdf') {
      const res = await runWorkerWithRetries(db, jobId, auth.userId, 'office_to_pdf', {
        title: docTitle,
        lines: ocrParagraphs.length ? ocrParagraphs : ['Office document rendered cleanly to PDF.'],
      });
      outputBytes = Buffer.from(res.base64, 'base64');
    } else if (jt === 'extract_pdf' && Array.isArray(parsed.data.options?.page_ops)) {
      const res = await runWorkerWithRetries(db, jobId, auth.userId, 'organize_pdf', {
        pdf_base64: basePdf.toString('base64'),
        page_ops: parsed.data.options.page_ops,
      });
      outputBytes = Buffer.from(res.base64, 'base64');
    } else {
      outputBytes = basePdf;
    }
  } else {
    outputBytes = new TextEncoder().encode((ocrParagraphs.length ? ocrParagraphs : [docTitle]).join('\n'));
  }

  const objectKey = `${auth.userId}/jobs/${jobId}/${outFilename}`;
  saveLocalObject(auth.userId, objectKey, outFilename, 'application/octet-stream', outputBytes, false, db);

  const completedAt = new Date().toISOString();
  db.prepare(
    `update conversion_jobs set status = 'completed', output_file_key = ?, output_size_bytes = ?, result_preview = ?, completed_at = ? where id = ?`,
  ).run(objectKey, outputBytes.byteLength, `Generated ${outFilename} (${outputBytes.byteLength} bytes).`, completedAt, jobId);

  return NextResponse.json({ job: db.prepare('select * from conversion_jobs where id = ?').get(jobId) }, { status: 201 });
}
