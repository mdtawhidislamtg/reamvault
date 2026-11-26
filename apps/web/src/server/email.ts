import type { DatabaseSync } from 'node:sqlite';
import { newId } from './db';

export interface EmailSendInput {
  userId: string | null;
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendTransactionalEmail(
  db: DatabaseSync,
  input: EmailSendInput,
): Promise<{ ok: boolean; delivery_mode: 'resend' | 'dev_outbox'; provider_id: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'DocScanner <no-reply@docscanner.local>';
  const now = new Date().toISOString();

  if (apiKey) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!resp.ok) {
      throw new Error(`Resend API error (${resp.status})`);
    }
    const data = (await resp.json()) as { id?: string };
    const providerId = data.id || newId('resend');
    db.prepare(
      `insert into email_outbox (id, user_id, to_email, subject, delivery_mode, provider_id, created_at) values (?, ?, ?, ?, 'resend', ?, ?)`,
    ).run(newId('mail'), input.userId, input.to, input.subject, providerId, now);
    return { ok: true, delivery_mode: 'resend', provider_id: providerId };
  }

  // Local dev/test mode without RESEND_API_KEY logs sanitized metadata to email_outbox (never prints secrets).
  const devId = newId('devmail');
  db.prepare(
    `insert into email_outbox (id, user_id, to_email, subject, delivery_mode, provider_id, created_at) values (?, ?, ?, ?, 'dev_outbox', ?, ?)`,
  ).run(newId('mail'), input.userId, input.to, input.subject, devId, now);
  return { ok: true, delivery_mode: 'dev_outbox', provider_id: devId };
}

export function buildVerifyEmailTemplate(verifyUrl: string): { subject: string; html: string; text: string } {
  return {
    subject: 'Verify your DocScanner email address',
    html: `<p>Welcome to DocScanner Suite.</p><p><a href="${verifyUrl}">Verify email address</a> (valid for 30 minutes).</p>`,
    text: `Welcome to DocScanner Suite. Verify your email address within 30 minutes: ${verifyUrl}`,
  };
}

export function buildMagicLinkTemplate(magicUrl: string): { subject: string; html: string; text: string } {
  return {
    subject: 'Your DocScanner sign-in link',
    html: `<p>Use this one-time link to sign in:</p><p><a href="${magicUrl}">Sign in to DocScanner</a></p>`,
    text: `Sign in to DocScanner (valid 30 minutes): ${magicUrl}`,
  };
}

export function buildResetPasswordTemplate(resetUrl: string): { subject: string; html: string; text: string } {
  return {
    subject: 'Reset your DocScanner password',
    html: `<p>Reset your password using the link below:</p><p><a href="${resetUrl}">Reset Password</a></p>`,
    text: `Reset your DocScanner password (valid 30 minutes): ${resetUrl}`,
  };
}

export function buildCollaboratorInviteTemplate(inviterName: string, resourceTitle: string, role: string, appUrl: string): { subject: string; html: string; text: string } {
  return {
    subject: `${inviterName} shared "${resourceTitle}" with you`,
    html: `<p>${inviterName} invited you as <strong>${role}</strong> on <strong>${resourceTitle}</strong>.</p><p><a href="${appUrl}/app/shared">Open Shared Hub</a></p>`,
    text: `${inviterName} invited you as ${role} on "${resourceTitle}". Open ${appUrl}/app/shared`,
  };
}
