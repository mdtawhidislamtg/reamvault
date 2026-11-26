import { chromium, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export { expect };

export const BASE_URL = Deno.env.get('E2E_BASE_URL') ?? 'http://127.0.0.1:3106';
const CHROMIUM_EXECUTABLE = '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';

async function fileExists(path: string): Promise<boolean> {
  try {
    await Deno.stat(path);
    return true;
  } catch {
    return false;
  }
}

export interface SessionOptions {
  viewport?: { width: number; height: number };
  timezoneId?: string;
  locale?: string;
  offline?: boolean;
  /** Allow expected 4xx HTTP resource logs when verifying invalid password / auth rejection. */
  allowHttp4xxConsole?: boolean;
}

export interface SessionHandle {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  errors: string[];
  fiveHundreds: string[];
}

/**
 * Launch Chromium with an isolated BrowserContext, console/pageerror/5xx failure monitors,
 * and automatic cleanup after the test body finishes.
 */
export async function withAppPage(
  optsOrFn: SessionOptions | ((h: SessionHandle) => Promise<void>),
  maybeFn?: (h: SessionHandle) => Promise<void>,
): Promise<void> {
  const opts = typeof optsOrFn === 'function' ? {} : optsOrFn;
  const fn = typeof optsOrFn === 'function' ? optsOrFn : maybeFn!;

  const hasPinned = await fileExists(CHROMIUM_EXECUTABLE);
  const browser = await chromium.launch({
    ...(hasPinned ? { executablePath: CHROMIUM_EXECUTABLE } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const context = await browser.newContext({
    baseURL: BASE_URL,
    viewport: opts.viewport ?? { width: 1280, height: 840 },
    timezoneId: opts.timezoneId ?? 'UTC',
    locale: opts.locale ?? 'en-US',
    acceptDownloads: true,
  });

  if (opts.offline) {
    await context.setOffline(true);
  }

  const page = await context.newPage();
  const errors: string[] = [];
  const fiveHundreds: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (opts.allowHttp4xxConsole && txt.includes('status of 4')) {
        return;
      }
      errors.push(`console.error: ${txt}`);
    }
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 500) {
      fiveHundreds.push(`${res.status()} ${res.url()}`);
    }
  });

  try {
    await fn({ browser, context, page, errors, fiveHundreds });
  } finally {
    await context.close();
    await browser.close();
  }

  if (fiveHundreds.length > 0) {
    throw new Error(`5xx server responses observed:\n${fiveHundreds.join('\n')}`);
  }
  if (errors.length > 0) {
    throw new Error(`Console/page errors observed:\n${errors.join('\n')}`);
  }
}

/** Run @axe-core/playwright WCAG scan on the active page. */
export async function scanAxe(
  page: Page,
  screenLabel: string,
  assertClean = true,
): Promise<Array<{ id: string; impact: string | null | undefined; help: string; nodes: number; targets: string[] }>> {
  const results = await new AxeBuilder({ page }).analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.length,
    targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
  }));
  if (assertClean && summary.length > 0) {
    throw new Error(`Axe violations on "${screenLabel}":\n${JSON.stringify(summary, null, 2)}`);
  }
  return summary;
}

/** Verify no unexpected horizontal overflow at current viewport width. */
export async function assertNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (metrics.scrollWidth > metrics.clientWidth + 2) {
    throw new Error(`Horizontal overflow on ${label}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`);
  }
}

export function e2eTest(name: string, fn: () => Promise<void>): void {
  Deno.test({
    name,
    sanitizeResources: false,
    sanitizeOps: false,
    fn,
  });
}
