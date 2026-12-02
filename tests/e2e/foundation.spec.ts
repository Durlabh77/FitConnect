import { expect, test } from '@playwright/test';

test('SSR and hydrated page show real database status without overflow or browser errors', async ({
  page,
  request,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const html = await request.get('/dev/diagnostics');
  expect(html.status()).toBe(200);
  expect(await html.text()).toContain('All foundation services connected');
  expect(await html.text()).not.toMatch(/local_only_change_me|postgresql:\/\/|password_hash/);
  expect(html.headers()['content-security-policy']).toContain("'nonce-");
  expect(html.headers()['content-security-policy']).not.toContain("'unsafe-inline'");
  await page.goto('/dev/diagnostics');
  await expect(
    page.getByRole('heading', { name: 'All foundation services connected' }),
  ).toBeVisible();
  await expect(page.getByText('Development fixture found.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByRole('button', { name: 'Check again' })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  expect(errors).toEqual([]);
  await page.screenshot({
    path: `.local/artifacts/foundation-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('a failed refresh has a recoverable accessible state and can retry', async ({ page }) => {
  await page.goto('/dev/diagnostics');
  let releaseResponse!: () => void;
  const pendingResponse = new Promise<void>((resolve) => {
    releaseResponse = resolve;
  });
  await page.route('**/resources/system-status', async (route) => {
    await pendingResponse;
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ kind: 'unavailable', code: 'DEPENDENCY_UNAVAILABLE' }),
    });
  });
  await page.getByRole('button', { name: 'Check again' }).click();
  try {
    await expect(page.getByRole('button', { name: 'Checking…' })).toBeDisabled();
  } finally {
    releaseResponse();
  }
  await expect(page.getByRole('heading', { name: 'Service check unavailable' })).toBeVisible();
  await page.unroute('**/resources/system-status');
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(
    page.getByRole('heading', { name: 'All foundation services connected' }),
  ).toBeVisible();
});

test('a real database connection failure renders a safe SSR outage state', async ({
  page,
  request,
}) => {
  const html = await request.get('http://127.0.0.1:4174/dev/diagnostics');
  expect(html.status()).toBe(200);
  expect(await html.text()).toContain('Service check unavailable');
  expect(await html.text()).not.toMatch(/postgresql:\/\/|local_only_change_me|ECONNREFUSED/);
  await page.goto('http://127.0.0.1:4174/dev/diagnostics');
  await expect(page.getByRole('heading', { name: 'Service check unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByRole('button', { name: 'Check again' })).toBeEnabled();
  expect((await request.get('http://127.0.0.1:4101/health/live')).status()).toBe(200);
  expect((await request.get('http://127.0.0.1:4101/health/ready')).status()).toBe(503);
});

test('public page is meaningful without JavaScript and unimplemented routes are truthful', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/dev/diagnostics`);
  await expect(
    page.getByRole('heading', { name: 'All foundation services connected' }),
  ).toBeVisible();
  expect(await page.locator('meta[name="robots"]').getAttribute('content')).toContain('noindex');
  const response = await page.goto(`${baseURL}/not-implemented`);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await context.close();
});
