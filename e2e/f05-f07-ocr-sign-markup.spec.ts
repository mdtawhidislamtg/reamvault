import { e2eTest, expect, scanAxe, withAppPage } from './_harness.ts';

e2eTest('F05-H1, F05-E2 OCR recognition, translation, Word export & axe on Image/Word tabs', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/docs/doc-contract-01/ocr');
    await expect(page.getByLabel('Recognized OCR text')).toBeVisible();
    await scanAxe(page, '/app/docs/[id]/ocr (Word)');

    await page.getByText(/Recognition Languages/i).click();
    await page.getByRole('button', { name: 'Spanish' }).click();

    const [ocrRes] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/ocr') && res.request().method() === 'POST'),
      page.getByRole('button', { name: 'Run OCR Recognition' }).click(),
    ]);
    expect(ocrRes.status()).toBe(200);
    const ocrPayload = (await ocrRes.json()) as { lang?: string };
    expect(ocrPayload.lang ?? '').toContain('spa');
    await expect(page.getByRole('status')).toContainText(/OCR saved/i);

    await page.getByRole('button', { name: 'Translate' }).click();
    await expect(page.getByLabel('Recognized OCR text')).toHaveValue(/Translated -> Spanish Preview/);

    await page.getByRole('tab', { name: 'Image' }).click();
    await expect(page.getByAltText('Source page for OCR')).toBeVisible();
    await scanAxe(page, '/app/docs/[id]/ocr (Image)');
    await page.getByRole('tab', { name: 'Image' }).press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Word' })).toHaveAttribute('aria-selected', 'true');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export as Word' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.docx$/i);
  });
});

e2eTest('F05-E1 offline mode disables Cloud Precise OCR and keeps Local Fast active', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app');
    await page.getByRole('button', { name: 'Simulate Offline' }).click();
    await page.goto('/app/docs/doc-contract-01/ocr');
    await expect(page.getByRole('button', { name: 'Cloud Precise' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Local Fast (Offline)' })).toBeEnabled();
  });
});

e2eTest('F06-H1 & F06-E1 draw e-signature, keyboard scale +/- , and apply to all pages', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/docs/doc-contract-01/sign');
    await scanAxe(page, '/app/docs/[id]/sign');

    await page.getByLabel('Template Name').fill('Elena Vance Approved');
    const canvas = page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Signature canvas missing bounding box');
    await page.mouse.move(box.x + 40, box.y + 50);
    await page.mouse.down();
    await page.mouse.move(box.x + 180, box.y + 80);
    await page.mouse.up();

    await page.getByRole('button', { name: 'Save Drawn Signature' }).click();
    await expect(page.getByRole('status')).toContainText('Elena Vance Approved');

    const placementBox = page.getByLabel(/Elena Vance Approved placement box/i);
    await placementBox.focus();
    await placementBox.press('=');
    await expect(placementBox).toHaveAttribute('aria-label', /\(110%\)/);

    await page.getByRole('button', { name: /Apply to All Pages/i }).first().click();
    await expect(page.getByRole('status')).toContainText(/applied to all 2 pages/i);

    await page.goto('/app/docs/doc-contract-01/pages/pg-01');
    await scanAxe(page, '/app/docs/[id]/pages/[pageId]');
    await expect(page.getByAltText('Applied signature overlay').first()).toBeVisible();
  });
});

e2eTest('F07-H1, F07-E1, F07-N1 markup watermark + redact + empty guard + non-destructive delete', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/docs/doc-contract-01/markup');
    await scanAxe(page, '/app/docs/[id]/markup');

    await page.getByRole('button', { name: 'Anti-Theft Tiled' }).click();
    await page.getByLabel('Text / Watermark / Note Content').fill('BOARD REVIEW COPY');
    await page.getByRole('button', { name: /Add anti theft Layer/i }).click();
    await expect(page.getByText('anti_theft: BOARD REVIEW COPY')).toBeVisible();

    await page.getByLabel('Text / Watermark / Note Content').fill('');
    const countBefore = await page.getByRole('button', { name: 'Delete layer' }).count();
    await page.getByRole('button', { name: /Add anti theft Layer/i }).click();
    expect(await page.getByRole('button', { name: 'Delete layer' }).count()).toBe(countBefore);

    await page.getByRole('button', { name: 'Blackout Redact' }).click();
    const canvas = page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Markup canvas missing');
    await page.mouse.move(box.x + 80, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + 90);
    await page.mouse.up();
    await expect(page.getByRole('button', { name: 'Delete layer' })).toHaveCount(countBefore + 1);

    await page.getByRole('button', { name: 'Delete layer' }).last().click();
    await expect(page.getByRole('button', { name: 'Delete layer' })).toHaveCount(countBefore);
  });
});
