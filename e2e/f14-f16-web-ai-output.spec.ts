import { assertNoHorizontalOverflow, e2eTest, expect, scanAxe, withAppPage } from './_harness.ts';

e2eTest('F14-H1 & F14-E1 Web online PDF tool workspace, cloud import, double-click submit & back button', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/');
    await scanAxe(page, '/ (Web Landing)');
    await page.getByRole('link', { name: /Protect PDF/i }).click();
    await page.waitForURL('**/tools/protect-pdf');
    await scanAxe(page, '/tools/protect-pdf');

    await page.getByRole('button', { name: 'Import from Cloud' }).click();
    await page.getByLabel('Opening Password').fill('vault-2026');
    const submitBtn = page.getByRole('button', { name: /Run Protect PDF with Password/i });
    await Promise.all([submitBtn.click(), submitBtn.click()]);
    await expect(page.getByRole('status')).toContainText('protect-pdf-output.pdf');

    const [encDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download Result' }).click(),
    ]);
    const encPath = await encDownload.path();
    if (!encPath) throw new Error('Expected downloaded encrypted PDF path');
    const encText = new TextDecoder('latin1').decode(await Deno.readFile(encPath));
    expect(encText.startsWith('%PDF-')).toBe(true);
    expect(encText.includes('/Encrypt')).toBe(true);

    await page.goto('/tools/pdf-to-ppt');
    await scanAxe(page, '/tools/pdf-to-ppt');
    await page.getByRole('button', { name: 'Import from Cloud' }).click();
    await page.getByRole('button', { name: /Run PDF to PowerPoint/i }).click();
    await expect(page.getByRole('status')).toContainText('pdf-to-ppt-output.pptx');
    const [pptDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download Result' }).click(),
    ]);
    const pptPath = await pptDownload.path();
    if (!pptPath) throw new Error('Expected downloaded PPTX path');
    const pptBytes = await Deno.readFile(pptPath);
    expect(pptBytes[0]).toBe(0x50);
    expect(pptBytes[1]).toBe(0x4b);

    await page.goto('/tools/protect-pdf');
    await page.goBack();
    await expect(page).toHaveURL(/\/tools\/pdf-to-ppt/);
  });
});

e2eTest('F15-H1 & F15-E1 AI utilities JSON/LaTeX/Tamper execution + offline warning toast', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/ai-tools');
    await scanAxe(page, '/app/ai-tools');

    await page.getByLabel('Target Document').selectOption('doc-receipt-02');
    await page.getByRole('button', { name: /Invoice & Receipt Structured JSON/i }).click();
    const [receiptRes] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/ai') && res.request().method() === 'POST'),
      page.getByRole('button', { name: 'Run Selected Utility' }).click(),
    ]);
    expect(receiptRes.status()).toBe(200);
    await expect(page.locator('pre')).toContainText('INV-2026-1189');

    await page.getByRole('button', { name: /Math Formula Extractor/i }).click();
    await page.getByRole('button', { name: 'Run Selected Utility' }).click();
    await expect(page.locator('pre')).toContainText('\\int_');

    await page.getByRole('button', { name: /Test Paper Handwriting Eraser/i }).click();
    await page.getByRole('button', { name: 'Run Selected Utility' }).click();
    await expect(page.getByAltText('Processed AI utility output')).toBeVisible();

    await page.getByRole('button', { name: 'Simulate Offline' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /You are offline/i })).toBeVisible();
  });
});

e2eTest('F16-H1 & F16-N1 Web login (real /api/auth/login), invalid password error, Email-to-Myself, Privacy & TZ check', async () => {
  await withAppPage({ allowHttp4xxConsole: true, timezoneId: 'America/New_York' }, async ({ page }) => {
    await page.goto('/login');
    await scanAxe(page, '/login');

    await page.getByLabel('Email address').fill('workspace@reamvault.local');
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('wrong-password');
    await page.getByRole('button', { name: 'Sign In to Dashboard' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /Invalid email or password|Authentication/i })).toBeVisible();

    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('demo-password-123');
    await page.getByRole('button', { name: 'Sign In to Dashboard' }).click();
    await page.waitForURL('**/dashboard');

    await page.goto('/app/share/doc-contract-01');
    await page.getByRole('button', { name: 'Send PDF to My Inbox' }).click();
    await expect(page.getByRole('status')).toContainText(/email delivery/i);

    await page.goto('/privacy');
    await scanAxe(page, '/privacy');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('/terms');
    await scanAxe(page, '/terms');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.goto('/app/me');
    await scanAxe(page, '/app/me');
    await expect(page.getByText('Current Device')).toBeVisible();
    await page.goto('/app/auth');
    await scanAxe(page, '/app/auth');
    await page.goto('/design');
    await scanAxe(page, '/design');
  });
});

e2eTest('F16-E1 Multi-context Active Sessions UI lists and revokes second device session', async () => {
  await withAppPage(async ({ browser, page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('workspace@reamvault.local');
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('demo-password-123');
    await page.getByRole('button', { name: 'Sign In to Dashboard' }).click();
    await page.waitForURL('**/dashboard');

    const secondCtx = await browser.newContext({ baseURL: new URL(page.url()).origin });
    try {
      const secondPage = await secondCtx.newPage();
      await secondPage.goto('/login');
      await secondPage.getByLabel('Email address').fill('workspace@reamvault.local');
      await secondPage.getByRole('textbox', { name: 'Password', exact: true }).fill('demo-password-123');
      await secondPage.getByRole('button', { name: 'Sign In to Dashboard' }).click();
      await secondPage.waitForURL('**/dashboard');

      await page.goto('/app/me');
      await expect(page.getByText('Current Device')).toBeVisible();
      const items = page.locator('ul li').filter({ hasText: 'Expires' });
      const countBefore = await items.count();
      expect(countBefore).toBeGreaterThanOrEqual(2);

      const nonCurrent = items.filter({ hasNotText: 'Current Device' }).first();
      await nonCurrent.getByRole('button', { name: 'Revoke' }).click();
      await expect(page.getByRole('status')).toContainText(/Session revoked/i);
      await expect(items).toHaveCount(countBefore - 1);

      const secondMe = await secondCtx.request.get('/api/me');
      expect(secondMe.status()).toBe(401);
    } finally {
      await secondCtx.close();
    }
  });
});

e2eTest('Cross-viewport layout responsiveness & all 35-route axe audit (390px and 1440px)', async () => {
  const routes390 = [
    '/', '/login', '/privacy', '/terms', '/design', '/dashboard', '/dashboard/docs/doc-contract-01',
    '/tools/merge-pdf', '/tools/protect-pdf', '/app', '/app/auth', '/app/lock', '/app/files',
    '/app/search', '/app/shared', '/app/tools', '/app/pdf-tools', '/app/ai-tools', '/app/trash',
    '/app/me', '/app/capture', '/app/capture/id', '/app/capture/book', '/app/import',
    '/app/crop?docId=doc-contract-01', '/app/enhance?docId=doc-contract-01',
    '/app/collage?docId=doc-contract-01', '/app/docs/doc-contract-01',
    '/app/docs/doc-contract-01/pages/pg-01', '/app/docs/doc-contract-01/ocr',
    '/app/docs/doc-contract-01/markup', '/app/docs/doc-contract-01/sign',
    '/app/docs/doc-contract-01/pdf', '/app/share/doc-contract-01', '/s/northwind-msa-2026',
  ];
  await withAppPage({ viewport: { width: 390, height: 844 } }, async ({ page }) => {
    for (const path of routes390) {
      await page.goto(path);
      await assertNoHorizontalOverflow(page, `${path} @390px`);
      await scanAxe(page, `${path} @390px`);
    }
  });
  await withAppPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
    for (const path of ['/', '/app', '/app/files', '/app/docs/doc-contract-01', '/dashboard']) {
      await page.goto(path);
      await assertNoHorizontalOverflow(page, `${path} @1440px`);
      await scanAxe(page, `${path} @1440px`);
    }
  });
});
