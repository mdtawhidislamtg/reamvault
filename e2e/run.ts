/**
 * Boot an isolated Next.js production server against a fresh temporary SQLite DB + uploads dir,
 * execute Playwright E2E + axe specs in e2e/, and tear down cleanly.
 */
import { dirname, join, resolve } from 'node:path';

const REPO_ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const WEB_DIR = join(REPO_ROOT, 'apps/web');
const TMP_DIR = await Deno.makeTempDir({ prefix: 'reamvault_e2e_pw_' });
const DB_PATH = join(TMP_DIR, 'e2e.db');
const UPLOAD_DIR = join(TMP_DIR, 'uploads');
const PORT = '3106';
const BASE_URL = `http://127.0.0.1:${PORT}`;

const serverCmd = new Deno.Command('deno', {
  args: ['run', '-A', 'node_modules/next/dist/bin/next', 'start', '-p', PORT],
  cwd: WEB_DIR,
  env: {
    ...Deno.env.toObject(),
    APP_URL: BASE_URL,
    LOCAL_DB_PATH: DB_PATH,
    LOCAL_UPLOAD_DIR: UPLOAD_DIR,
    SESSION_SECRET: 'e2e-session-secret-0123456789abcdef',
    TOKEN_ENCRYPTION_KEY: 'e2e-token-key-0123456789abcdef',
    WORKER_WEBHOOK_SECRET: 'e2e-webhook-secret',
    CRON_SECRET: 'e2e-cron-secret',
  },
  stdout: 'null',
  stderr: 'piped',
});

const serverProc = serverCmd.spawn();
const stderrDrain = (async () => {
  const reader = serverProc.stderr.getReader();
  while (true) {
    const { done } = await reader.read();
    if (done) break;
  }
})();

async function waitForHealth(): Promise<void> {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) {
        await res.body?.cancel();
        return;
      }
      await res.body?.cancel();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Next.js server failed to respond on /api/health');
}

let exitCode = 1;
try {
  await waitForHealth();
  const filter = Deno.args;
  let targets: string[] = filter;
  if (targets.length === 0) {
    const found: string[] = [];
    for await (const entry of Deno.readDir(join(REPO_ROOT, 'e2e'))) {
      if (entry.isFile && entry.name.endsWith('.spec.ts')) {
        found.push(join(REPO_ROOT, 'e2e', entry.name));
      }
    }
    targets = found.sort();
  }
  const testCmd = new Deno.Command('deno', {
    args: [
      'test',
      '-A',
      '--no-check',
      '--config',
      join(REPO_ROOT, 'e2e/deno.json'),
      ...targets,
    ],
    cwd: WEB_DIR,
    env: {
      ...Deno.env.toObject(),
      E2E_BASE_URL: BASE_URL,
    },
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const status = await testCmd.output();
  exitCode = status.code;
} finally {
  try {
    serverProc.kill('SIGTERM');
    await serverProc.status;
    await stderrDrain;
  } catch {
    // ignore
  }
  try {
    await Deno.remove(TMP_DIR, { recursive: true });
  } catch {
    // ignore
  }
}

Deno.exit(exitCode);
