import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/server/db';
import { verifyWebhookSignature } from '@/server/security';

const WorkerCallbackSchema = z.object({
  event_id: z.string().min(4).max(120),
  job_id: z.string().min(1),
  status: z.enum(['completed', 'failed']),
  output_file_key: z.string().optional(),
  error_message: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const secret = process.env.WORKER_WEBHOOK_SECRET || 'dev-worker-webhook-secret';
  const sig = req.headers.get('x-worker-signature');

  if (!verifyWebhookSignature(rawBody, sig, secret)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  const parsed = WorkerCallbackSchema.safeParse(JSON.parse(rawBody || '{}'));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });

  const db = getDb();
  const seen = db.prepare('select event_id from webhook_events where event_id = ?').get(parsed.data.event_id);
  if (seen) {
    return NextResponse.json({ accepted: true, idempotent_replay: true });
  }

  const now = new Date().toISOString();
  db.prepare('insert into webhook_events (event_id, source, processed_at) values (?, ?, ?)').run(
    parsed.data.event_id,
    'document_worker',
    now,
  );

  db.prepare(
    `update conversion_jobs set status = ?, output_file_key = coalesce(?, output_file_key), error_message = ?, completed_at = ? where id = ?`,
  ).run(
    parsed.data.status,
    parsed.data.output_file_key ?? null,
    parsed.data.error_message ?? null,
    now,
    parsed.data.job_id,
  );

  return NextResponse.json({ accepted: true });
}
