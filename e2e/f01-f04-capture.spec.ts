import { Buffer } from 'node:buffer';
import { assertNoHorizontalOverflow, e2eTest, expect, scanAxe, withAppPage } from './_harness.ts';

e2eTest('F01-H1 & F01-E4 single scan -> crop -> enhance -> HD PDF download (mobile 390px + axe)', async () => {
  await withAppPage({ viewport: { width: 390, height: 844 } }, async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
    await assertNoHorizontalOverflow(page, '/app (mobile)');
    await scanAxe(page, '/app (mobile)');

    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await page.waitForURL('**/app/capture');
    await scanAxe(page, '/app/capture (mobile)');
    await page.getByRole('button', { name: 'Capture photo' }).click();

    await page.waitForURL('**/app/crop?docId=*');
    await assertNoHorizontalOverflow(page, '/app/crop (mobile)');
    await scanAxe(page, '/app/crop (mobile)');
    await page.getByRole('button', { name: /Apply Crop & Enhance Filters/i }).click();

    await page.waitForURL('**/app/enhance?docId=*');
    await expect(page.getByRole('radiogroup', { name: 'Enhancement filters' })).toBeVisible();
    await page.getByRole('radio', { name: 'Magic Color' }).click();
    await scanAxe(page, '/app/enhance (mobile)');
    await page.getByRole('button', { name: /Save to Document/i }).click();

    await page.waitForURL('**/app/docs/*');
    await assertNoHorizontalOverflow(page, '/app/docs/[id] (mobile)');
    await scanAxe(page, '/app/docs/[id] (mobile)');
    await page.getByRole('button', { name: 'PDF Preview' }).click();

    await page.waitForURL('**/app/docs/*/pdf');
    await expect(page.getByText('Zero Watermarks · Full HD')).toBeVisible();
    await scanAxe(page, '/app/docs/[id]/pdf (mobile)');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
  });
});

e2eTest('F01-E1 & F01-N1 camera denied fallback and unsupported import error', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/capture?state=no-permission');
    await expect(page.getByRole('heading', { name: 'Camera permission denied' })).toBeVisible();
    await page.getByRole('button', { name: 'Import from Gallery' }).click();
    await page.waitForURL('**/app/import');
    await scanAxe(page, '/app/import');

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'malware.exe',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('MZ'),
    });
    await expect(page.getByRole('alert').filter({ hasText: 'Unsupported file type' })).toContainText('Unsupported file type: malware.exe');
  });
});

e2eTest('F01-E2 & F01-E3 keyboard corner nudge, reload persistence, and back button', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/capture');
    await page.getByRole('button', { name: 'Capture photo' }).click();
    await page.waitForURL('**/app/crop?docId=*');
    const urlBeforeReload = page.url();

    const corner = page.getByRole('button', { name: /Top-left corner/i });
    await corner.focus();
    await corner.press('Shift+ArrowRight');
    await expect(corner).toHaveAttribute('aria-label', /\(9%,/);

    await page.getByRole('button', { name: 'Rotate Right' }).click();
    await page.reload();
    expect(page.url()).toBe(urlBeforeReload);
    await expect(page.getByText(/Page 1 of 1/)).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/app\/capture/);
  });
});

e2eTest('F02-H1, F02-E1, F02-N1 batch scan, multi-page reorder, and missing doc guard', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/capture');
    await page.getByRole('button', { name: 'Batch', exact: true }).click();
    const shutter = page.getByRole('button', { name: 'Capture photo' });
    await shutter.click();
    await shutter.click();
    await shutter.click();
    await page.getByRole('button', { name: 'Done (3)' }).click();

    await page.waitForURL('**/app/crop?docId=*');
    await expect(page.getByText(/Page 1 of 3/)).toBeVisible();
    await page.getByRole('button', { name: 'P2' }).click();
    await expect(page.getByText(/Page 2 of 3/)).toBeVisible();
    await page.getByRole('button', { name: /Apply Crop & Enhance Filters/i }).click();

    await page.waitForURL('**/app/enhance?docId=*');
    await expect(page.getByLabel(/Apply filter to all 3 pages/)).toBeChecked();
    await page.getByRole('button', { name: /Save to Document/i }).click();

    await page.waitForURL('**/app/docs/*');
    await page.getByLabel('Select page 1').check();
    await page.getByLabel('Select page 2').check();
    await page.getByRole('button', { name: /Batch Rotate/i }).click();
    await page.getByRole('button', { name: 'Move page 1 later' }).click();
    await expect(page.getByRole('button', { name: 'PDF Preview' })).toBeVisible();

    await page.goto('/app/docs/nonexistent-id-999');
    await expect(page.getByRole('heading', { name: 'Document not found' })).toBeVisible();
    await scanAxe(page, '/app/docs/missing');
  });
});

e2eTest('F03-H1, F03-E1, F03-E2 ID Card A4 composite, disabled guard, and emoji watermark', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/capture/id');
    await scanAxe(page, '/app/capture/id');
    const buildBtn = page.getByRole('button', { name: 'Make A4 Composite Now' });
    await expect(buildBtn).toBeDisabled();

    await page.getByRole('button', { name: /Passport Booklet/i }).click();
    await page.getByRole('button', { name: 'Capture Front' }).click();
    await expect(buildBtn).toBeDisabled();
    await page.getByRole('button', { name: 'Capture Back' }).click();
    await expect(buildBtn).toBeEnabled();

    await page.getByLabel('Watermark Text').fill('CONFIDENTIAL · ÉDITION 2026 🔒');
    await buildBtn.click();

    await page.waitForURL('**/app/docs/*');
    await expect(page.getByRole('heading', { level: 2, name: /ID_Copy_passport_/i })).toBeVisible();
  });
});

e2eTest('F04-H1 & F04-E1 Book dual-page A/B split capture and zero-spread compile guard', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/capture/book');
    await scanAxe(page, '/app/capture/book');

    await page.getByRole('button', { name: /Capture Spread/i }).click();
    await page.getByRole('button', { name: /Capture Spread/i }).click();
    await expect(page.getByRole('button', { name: /2 spreads = 4 pages/i })).toBeVisible();
    await page.getByRole('button', { name: 'Compile Split Pages' }).click();

    await page.waitForURL('**/app/docs/*');
    await expect(page.getByRole('heading', { level: 2, name: /\(4p\)/ })).toBeVisible();

    await page.goto('/app/capture/book');
    await page.getByRole('button', { name: 'Compile Split Pages' }).click();
    await page.waitForURL('**/app/docs/*');
    await expect(page.getByRole('heading', { level: 2, name: /\(2p\)/ })).toBeVisible();
  });
});
