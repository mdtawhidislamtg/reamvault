import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { runMaintenanceCron } from '@/server/jobs';

export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET || 'dev-cron-secret';
  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized cron trigger' }, { status: 401 });
  }

  const db = getDb();
  const result = runMaintenanceCron(db);
  return NextResponse.json({ ok: true, ...result });
}
