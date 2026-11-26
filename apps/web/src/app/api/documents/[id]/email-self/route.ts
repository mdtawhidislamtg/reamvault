import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { authorizeDocument, getAuthenticatedUser } from '@/server/auth';
import { sendTransactionalEmail } from '@/server/email';
import { EmailSelfSchema } from '@/server/schemas';
import { checkRateLimit } from '@/server/security';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = checkRateLimit(`email_self:${auth.userId}`, 20, 60 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: 'Email rate limit exceeded' }, { status: 429 });

  const { id } = await params;
  const parsed = EmailSelfSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid email request' }, { status: 400 });

  const db = getDb();
  const access = authorizeDocument(db, auth.userId, id, 'viewer');
  if (!access) return NextResponse.json({ error: 'Forbidden or document not found' }, { status: 403 });

  const toEmail = parsed.data.to_email ?? auth.email;
  const docTitle = String(access.doc.title);
  const mail = await sendTransactionalEmail(db, {
    userId: auth.userId,
    to: toEmail,
    subject: `DocScanner Export: ${docTitle}`,
    html: `<p>Your watermark-free ${parsed.data.format.toUpperCase()} export for <strong>${docTitle}</strong> is ready.</p>`,
    text: `Your watermark-free ${parsed.data.format.toUpperCase()} export for "${docTitle}" is ready.`,
  });

  return NextResponse.json({ sent: true, ...mail });
}
