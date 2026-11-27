import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { DatabaseSync } from 'node:sqlite';
import { newId } from './db';

export function getUploadDir(): string {
  const dir = path.resolve(process.cwd(), process.env.LOCAL_UPLOAD_DIR || './data/uploads');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function saveLocalObject(userId: string | null, objectKey: string, filename: string, mimeType: string, bytes: Uint8Array, isEphemeral = false, db?: DatabaseSync): void {
  const safeKey = objectKey.replace(/[^a-zA-Z0-9._/-]/g, '_');
  const fullPath = path.join(getUploadDir(), safeKey);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, bytes);
  if (db) {
    db.prepare(
      `insert or replace into uploaded_files (object_key, user_id, filename, mime_type, size_bytes, is_ephemeral, created_at) values (?, ?, ?, ?, ?, ?, ?)`,
    ).run(safeKey, userId, filename, mimeType, bytes.byteLength, isEphemeral ? 1 : 0, new Date().toISOString());
  }
}

export function readLocalObject(objectKey: string): Uint8Array | null {
  const safeKey = objectKey.replace(/[^a-zA-Z0-9._/-]/g, '_');
  const fullPath = path.resolve(getUploadDir(), safeKey);
  if (!fullPath.startsWith(getUploadDir())) return null;
  if (!fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath);
}

export function deleteUserUploadedFiles(db: DatabaseSync, userId: string): void {
  const rows = db.prepare('select object_key from uploaded_files where user_id = ?').all(userId) as Array<{ object_key: string }>;
  for (const r of rows) {
    const fullPath = path.resolve(getUploadDir(), r.object_key);
    if (fullPath.startsWith(getUploadDir()) && fs.existsSync(fullPath)) {
      fs.rmSync(fullPath, { force: true });
    }
  }
}

export type WorkerCommand =
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'compress_pdf'
  | 'encrypt_pdf'
  | 'merge_pdf'
  | 'slice_pdf'
  | 'pdf_to_jpg_zip'
  | 'pdf_to_long_image'
  | 'office_to_pdf'
  | 'organize_pdf'
  | 'cv_enhance'
  | 'test_erase'
  | 'watermark_remove'
  | 'photo_restore'
  | 'tamper_check'
  | 'receipt_extract';

export function getWorkerDir(): string {
  const configured = process.env.WORKER_DIR?.trim();
  if (configured) return path.resolve(configured);
  const candidates = [
    path.resolve(process.cwd(), '../../services/worker'),
    path.resolve(process.cwd(), 'services/worker'),
  ];
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'doc_processor.py'))) ?? candidates[0];
}

export function runPythonWorkerJson<T = { base64: string; size: number }>(
  command: WorkerCommand,
  payload: Record<string, unknown>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(getWorkerDir(), 'doc_processor.py');
    const child = spawn('python3', [scriptPath, command]);
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Worker ${command} timed out`));
    }, 15000);

    child.stdout.on('data', (d: Buffer) => {
      out += d.toString();
    });
    child.stderr.on('data', (d: Buffer) => {
      err += d.toString();
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0 && out.trim()) {
        try {
          resolve(JSON.parse(out));
          return;
        } catch (parseErr) {
          reject(parseErr);
          return;
        }
      }
      reject(new Error(err || `Worker exited with code ${code}`));
    });
    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

export function runPythonWorker(
  command: WorkerCommand,
  payload: Record<string, unknown>,
): Promise<{ base64: string; size: number }> {
  return runPythonWorkerJson<{ base64: string; size: number }>(command, payload);
}

export async function runWorkerJsonWithRetries<T = { base64: string; size: number }>(
  db: DatabaseSync,
  jobId: string,
  userId: string,
  command: WorkerCommand,
  payload: Record<string, unknown>,
  maxAttempts = 3,
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      db.prepare(`update conversion_jobs set status = 'running', attempts = ? where id = ?`).run(attempt, jobId);
      return await runPythonWorkerJson<T>(command, payload);
    } catch (err) {
      lastErr = err;
    }
  }
  const msg = lastErr instanceof Error ? lastErr.message : 'Worker failed';
  const now = new Date().toISOString();
  db.prepare(`update conversion_jobs set status = 'failed', error_message = ?, completed_at = ? where id = ?`).run(msg, now, jobId);
  db.prepare(`insert into dead_letter_jobs (id, job_id, user_id, reason, payload_json, created_at) values (?, ?, ?, ?, ?, ?)`).run(
    newId('dlq'),
    jobId,
    userId,
    msg,
    JSON.stringify({ command }),
    now,
  );
  throw new Error(msg);
}

export function runWorkerWithRetries(
  db: DatabaseSync,
  jobId: string,
  userId: string,
  command: WorkerCommand,
  payload: Record<string, unknown>,
  maxAttempts = 3,
): Promise<{ base64: string; size: number }> {
  return runWorkerJsonWithRetries<{ base64: string; size: number }>(db, jobId, userId, command, payload, maxAttempts);
}

export function runMaintenanceCron(db: DatabaseSync): { expiredLinks: number; deletedTokens: number; deletedSessions: number; purgedEphemeralFiles: number } {
  const nowIso = new Date().toISOString();
  const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const linksRes = db.prepare(`update share_links set is_revoked = 1 where is_revoked = 0 and expires_at is not null and expires_at < ?`).run(nowIso);
  const tokensRes = db.prepare(`delete from auth_tokens where expires_at < ?`).run(nowIso);
  const sessRes = db.prepare(`delete from user_sessions where expires_at < ?`).run(nowIso);

  const ephemeral = db.prepare(`select object_key from uploaded_files where is_ephemeral = 1 and created_at < ?`).all(cutoff24h) as Array<{ object_key: string }>;
  for (const f of ephemeral) {
    const full = path.resolve(getUploadDir(), f.object_key);
    if (full.startsWith(getUploadDir()) && fs.existsSync(full)) fs.rmSync(full, { force: true });
  }
  const filesRes = db.prepare(`delete from uploaded_files where is_ephemeral = 1 and created_at < ?`).run(cutoff24h);

  return {
    expiredLinks: Number(linksRes.changes ?? 0),
    deletedTokens: Number(tokensRes.changes ?? 0),
    deletedSessions: Number(sessRes.changes ?? 0),
    purgedEphemeralFiles: Number(filesRes.changes ?? 0),
  };
}
