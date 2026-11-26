import { BASE_URL, e2eTest, expect, scanAxe, withAppPage } from './_harness.ts';

e2eTest('F11-H1 & F11-E1 offline scan queues sync, flushes on reconnect, renders dashboard & skeleton/error states', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app');
    await page.getByRole('button', { name: 'Simulate Offline' }).click();
    await expect(page.getByText('Offline', { exact: true }).first()).toBeVisible();

    await page.goto('/app/capture');
    await page.getByRole('button', { name: 'Capture photo' }).click();
    await page.waitForURL('**/app/crop?docId=*');
    await page.getByRole('button', { name: /Apply Crop & Enhance Filters/i }).click();
    await page.waitForURL('**/app/enhance?docId=*');
    await page.getByRole('button', { name: /Save to Document/i }).click();
    await page.waitForURL('**/app/docs/*');

    await page.getByRole('button', { name: 'Go Online' }).click();
    await page.getByRole('button', { name: 'Sync now' }).click();
    await expect(page.getByText('Synced', { exact: true }).first()).toBeVisible();

    await page.goto('/dashboard');
    await scanAxe(page, '/dashboard');
    await expect(page.getByRole('button', { name: /Scan_/i }).first()).toBeVisible();

    await page.goto('/app?state=loading');
    await expect(page.getByLabel('Loading content')).toBeVisible();
    await page.goto('/app?state=error');
    await expect(page.getByRole('alert').filter({ hasText: /Unable to load workspace data/i })).toBeVisible();
  });
});

e2eTest('F12-H1 Shared Hub invite collaborator & Web document viewer comments + axe', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/shared');
    await scanAxe(page, '/app/shared');
    await page.getByLabel('Collaborator Email').fill('reviewer@team.local');
    await page.getByLabel('Permission Role').selectOption('commenter');
    await page.getByRole('button', { name: 'Send Collaboration Invite' }).click();
    await expect(page.getByText('reviewer@team.local', { exact: true })).toBeVisible();

    await page.goto('/dashboard/docs/doc-contract-01');
    await scanAxe(page, '/dashboard/docs/[id]');
    await page.getByRole('tab', { name: /Comments/i }).click();
    await page.getByLabel('Add review comment').fill('Verified signature block via E2E.');
    await page.getByRole('button', { name: 'Post' }).click();
    await expect(page.getByText('Verified signature block via E2E.')).toBeVisible();
  });
});

e2eTest('F12-E1 API second-user isolation: private documents and searches remain invisible', async () => {
  const emailA = `e2e_a_${Date.now()}@test.local`;
  const emailB = `e2e_b_${Date.now()}@test.local`;

  const signupA = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: emailA, password: 'Password123!', display_name: 'Alice E2E' }),
  });
  expect(signupA.status).toBe(201);
  const cookieA = signupA.headers.get('set-cookie')?.split(';')[0] ?? '';

  const createDocA = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({ title: 'Alice Isolated Secret Doc' }),
  });
  expect(createDocA.status).toBe(201);
  const docAId = ((await createDocA.json()) as { document: { id: string } }).document.id;

  const signupB = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: emailB, password: 'Password123!', display_name: 'Bob E2E' }),
  });
  expect(signupB.status).toBe(201);
  const cookieB = signupB.headers.get('set-cookie')?.split(';')[0] ?? '';

  const getByB = await fetch(`${BASE_URL}/api/documents/${docAId}`, { headers: { Cookie: cookieB } });
  expect([403, 404]).toContain(getByB.status);
  await getByB.body?.cancel();

  const searchByB = await fetch(`${BASE_URL}/api/search?q=Isolated`, { headers: { Cookie: cookieB } });
  const searchJson = (await searchByB.json()) as { documents: Array<{ id: string }> };
  expect(searchJson.documents.length).toBe(0);
});

e2eTest('F13-H1 & F13-E1 App Lock PIN, Private Folder PIN, and password-protected doc direct deep link guard', async () => {
  await withAppPage(async ({ page }) => {
    await page.goto('/app/files');
    await page.getByRole('button', { name: /Private Identity Vault/i }).click();
    await expect(page.getByRole('dialog', { name: 'Unlock Private Folder' })).toBeVisible();
    await page.getByLabel('Folder PIN').fill('0000');
    await page.getByRole('button', { name: 'Unlock' }).click();
    await expect(page.getByText('Incorrect folder PIN.')).toBeVisible();
    await page.getByLabel('Folder PIN').fill('2468');
    await page.getByRole('button', { name: 'Unlock' }).click();
    await expect(page.getByRole('button', { name: 'Employee Badge & Driver License A4 Copy', exact: true })).toBeVisible();

    await page.goto('/app/lock');
    await scanAxe(page, '/app/lock');
    await page.getByLabel('Security PIN').fill('9999');
    await page.getByRole('button', { name: 'Unlock Workspace' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Incorrect PIN' })).toBeVisible();
    await page.getByLabel('Security PIN').fill('2468');
    await page.getByRole('button', { name: 'Unlock Workspace' }).click();
    await page.waitForURL('**/app');

    // Deep-link directly to password-protected document sub-screens (doc-id-03) -> must gate access
    await page.goto('/app/docs/doc-id-03/pdf');
    await expect(page.getByRole('heading', { name: 'Protected Document' })).toBeVisible();
  });
});
