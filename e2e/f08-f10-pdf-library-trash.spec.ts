import { assertNoHorizontalOverflow, e2eTest, expect, scanAxe, withAppPage } from './_harness.ts';

e2eTest('F08-H1 & F08-E1 PDF merge/split suite & empty doc selection guard', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/pdf-tools');
    await scanAxe(page, '/app/pdf-tools');

    const runBtn = page.getByRole('button', { name: 'Run PDF Operation' });
    const checkboxes = page.locator('input[type="checkbox"]');
    const n = await checkboxes.count();
    for (let i = 0; i < n; i++) {
      if (await checkboxes.nth(i).isChecked()) await checkboxes.nth(i).uncheck();
    }
    await expect(runBtn).toBeDisabled();

    await checkboxes.first().check();
    await expect(runBtn).toBeEnabled();
    await page.getByRole('combobox', { name: 'Operation' }).selectOption('split_pdf');
    await page.getByRole('textbox', { name: /Page Range/i }).fill('1-2');
    await runBtn.click();
    await expect(page.getByRole('status')).toContainText(/DocScanner_split_pdf_/i);

    await page.getByRole('combobox', { name: 'Operation' }).selectOption('pdf_watermark_remove');
    await runBtn.click();
    await expect(page.getByRole('status')).toContainText(/DocScanner_pdf_watermark_remove_.*\.png/i);

    await page.goto('/app/tools');
    await scanAxe(page, '/app/tools');
    await expect(page.getByText(/DocScanner_split_pdf_/)).toBeVisible();
  });
});

e2eTest('F09-H1, F09-E1, F09-E2, F09-N1 encrypted PDF, mismatched password, share link cross-browser & wrong password', async () => {
  await withAppPage(async ({ browser, page }) => {
    await page.goto('/app/docs/doc-contract-01/pdf');
    await page.getByRole('button', { name: 'PDF Password' }).click();
    await scanAxe(page, '/app/docs/[id]/pdf modal');

    await page.getByLabel('Enter New Password').fill('topsecret99');
    await page.getByLabel('Re-enter Password').fill('wrongmatch');
    await page.getByRole('button', { name: 'OK' }).click();
    await expect(page.getByText('Passwords do not match.')).toBeVisible();

    await page.getByLabel('Re-enter Password').fill('topsecret99');
    await page.getByRole('button', { name: 'OK' }).click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    const path = await download.path();
    if (!path) throw new Error('Expected downloaded encrypted PDF file path');
    const rawPdf = await Deno.readFile(path);
    const pdfStr = new TextDecoder('latin1').decode(rawPdf);
    expect(pdfStr.startsWith('%PDF-')).toBe(true);
    expect(pdfStr.includes('/Encrypt')).toBe(true);

    // Sign in as workspace owner first so Share Link persists in backend SQLite for cross-browser access
    await page.goto('/login');
    await page.getByLabel('Email address').fill('workspace@docscanner.local');
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('demo-password-123');
    await page.getByRole('button', { name: 'Sign In to Dashboard' }).click();
    await page.waitForURL('**/dashboard');

    await page.goto('/app/share/doc-contract-01');
    await scanAxe(page, '/app/share/[id]');
    await page.getByLabel('Optional Link Password').fill('sharepass2026');
    await page.getByRole('button', { name: 'Generate Share Link' }).click();
    await expect(page.getByRole('status')).toContainText(/shareable cloud link/i);
    const shareUrl = await page.locator('span.font-mono').first().textContent();
    if (!shareUrl || !shareUrl.includes('/s/')) throw new Error(`Missing share URL: ${shareUrl}`);

    // Open in completely clean incognito context (simulating second user with empty localStorage & no cookies)
    const recipientCtx = await browser.newContext({ baseURL: new URL(page.url()).origin });
    const recipientPage = await recipientCtx.newPage();
    const rec5xx: string[] = [];
    recipientPage.on('response', (res) => {
      if (res.status() >= 500) rec5xx.push(`${res.status()} ${res.url()}`);
    });
    try {
      await recipientPage.goto(new URL(shareUrl).pathname);
      await expect(recipientPage.getByRole('heading', { name: 'Password-Protected Document' })).toBeVisible();
      await scanAxe(recipientPage, '/s/[token] recipient');
      await recipientPage.getByLabel('Enter Link Password').fill('badpass');
      await recipientPage.getByRole('button', { name: 'View Document' }).click();
      await expect(recipientPage.getByText('Incorrect link password.')).toBeVisible();
      await recipientPage.getByLabel('Enter Link Password').fill('sharepass2026');
      await recipientPage.getByRole('button', { name: 'View Document' }).click();
      await expect(recipientPage.getByRole('heading', { name: /Master Services Agreement/i })).toBeVisible();
      expect(rec5xx).toEqual([]);

      await recipientPage.goto('/s/northwind-msa-2026');
      await expect(recipientPage.getByRole('heading', { name: /Master Services Agreement/i })).toBeVisible();
      await scanAxe(recipientPage, '/s/northwind-msa-2026 open seed link');
    } finally {
      await recipientCtx.close();
    }
  });
});

e2eTest('F09-E3 expired share link returns 410 and renders Share link expired state cleanly', async () => {
  await withAppPage({ allowHttp4xxConsole: true }, async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('workspace@docscanner.local');
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill('demo-password-123');
    await page.getByRole('button', { name: 'Sign In to Dashboard' }).click();
    await page.waitForURL('**/dashboard');

    const expToken = await page.evaluate(async () => {
      const docRes = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Expired Link Doc' }),
      });
      const { document } = (await docRes.json()) as { document: { id: string } };
      const lnkRes = await fetch(`/api/documents/${document.id}/share-links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_role: 'view', expires_at: '2020-01-01T00:00:00.000Z' }),
      });
      const { share_link } = (await lnkRes.json()) as { share_link: { token: string } };
      return share_link.token;
    });

    await page.goto(`/s/${expToken}`);
    await expect(page.getByRole('heading', { name: 'Share link expired', level: 1 })).toBeVisible();
    await scanAxe(page, '/s/[token] expired 410');
  });
});

e2eTest('F10-H1, F10-E1, F10-E2 folders (emoji/long name), OCR search, tags, and Trash restore/purge', async () => {
  await withAppPage({ viewport: { width: 390, height: 844 } }, async ({ page }) => {
    await page.goto('/app/files');
    await assertNoHorizontalOverflow(page, '/app/files (mobile)');
    await scanAxe(page, '/app/files (mobile)');

    await page.getByRole('button', { name: 'New folder' }).click();
    await page.getByLabel('Folder Name').fill('Café Archive 2026 📁 — Extra Long Folder Label');
    await page.getByRole('button', { name: 'Create Folder' }).click();
    await expect(page.getByText('Café Archive 2026 📁 — Extra Long Folder Label')).toBeVisible();
    await assertNoHorizontalOverflow(page, '/app/files with long folder');

    await page.goto('/app/search');
    await scanAxe(page, '/app/search (mobile)');
    await page.getByPlaceholder("New tag name...").fill('Urgent2026');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Urgent2026' })).toBeVisible();

    await page.getByLabel(/Search titles, tags/i).fill('Net 30');
    await expect(page.getByText(/OCR match:.*Net 30/i)).toBeVisible();

    await page.getByLabel(/Search titles, tags/i).fill('zzznomatch999');
    await expect(page.getByRole('heading', { name: 'No documents matched' })).toBeVisible();
    await page.getByRole('button', { name: 'Reset Search' }).click();

    await page.goto('/app/trash');
    await scanAxe(page, '/app/trash (mobile)');
    await page.getByRole('button', { name: /Restore Draft Duplicate Parking Slip/i }).click();
    await expect(page.getByRole('status')).toContainText(/Restored/i);
    await expect(page.getByRole('heading', { name: 'Recycle Bin is empty' })).toBeVisible();

    await page.goto('/app/docs/doc-trashed-04');
    await page.getByRole('button', { name: 'Document options' }).click();
    await page.getByRole('button', { name: 'Move to Recycle Bin' }).click();
    await page.waitForURL('**/app/trash');
    await page.getByRole('button', { name: /Delete permanently Draft Duplicate Parking Slip/i }).click();
    await expect(page.getByRole('heading', { name: 'Recycle Bin is empty' })).toBeVisible();
  });
});
