import { expect, test, type Page } from '@playwright/test';

async function openFilters(page: Page) {
  const button = page.getByRole('button', { name: 'Filters', exact: true });
  if (await button.isVisible()) {
    await button.click();
    return page.getByRole('dialog', { name: 'Filters', exact: true });
  }
  return page.getByRole('complementary', { name: 'Gym filters' });
}
async function closeFilters(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Filters', exact: true });
  if (await dialog.isVisible()) await dialog.getByRole('button', { name: 'Show results' }).click();
}

test('invalid PIN is accessible; real service failure offers retry without fake fallback data', async ({
  page,
  request,
}) => {
  test.setTimeout(60000); // Several deliberately failed requests each have bounded timeouts.
  await page.goto('/');
  await page.getByPlaceholder('Enter city, area, or PIN code').fill('123');
  await page.getByRole('button', { name: 'Search gyms' }).click();
  await expect(page.getByRole('alert')).toContainText('six-digit Indian PIN');
  await expect(page).not.toHaveURL(/\/gyms/);
  expect((await request.get('/gyms?q=123')).status()).toBe(400);
  const failed = await request.get('http://127.0.0.1:4176/gyms?q=Bengaluru');
  expect(failed.status()).toBe(503);
  expect(await failed.text()).not.toContain('ECONNREFUSED');
  await page.goto('http://127.0.0.1:4176/gyms?q=Bengaluru', { waitUntil: 'domcontentloaded' });
  await expect(
    page.getByRole('heading', { name: 'Discovery is temporarily unavailable' }),
  ).toBeVisible();
  const retry = page.waitForResponse(
    (response) => response.url().includes('/gyms.data') && response.status() === 503,
  );
  await page.getByRole('button', { name: 'Retry discovery' }).click();
  await retry;
  await expect(
    page.getByRole('heading', { name: 'Discovery is temporarily unavailable' }),
  ).toBeVisible();
  await expect(page.locator('.gym-card')).toHaveCount(0);
  await page.goto('/gyms?q=Bengaluru');
  await expect(page.locator('.gym-card')).toHaveCount(5);
});

test('filter navigation shows skeletons only while an actual request is pending', async ({
  page,
}) => {
  await page.goto('/gyms?q=Bengaluru');
  let release!: () => void;
  const barrier = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/gyms.data?**', async (route) => {
    await barrier;
    await route.continue();
  });
  await page.getByLabel('Sort results', { exact: true }).selectOption('rating');
  try {
    await expect(page.getByRole('status', { name: 'Loading gym results' })).toBeVisible();
  } finally {
    release();
  }
  await expect(page.locator('.gym-card').first()).toContainText('Her Space');
});

test('manual search, accurate filters and refresh restore the URL without live calls', async ({
  page,
}) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4173')) external.push(request.url());
  });
  await page.goto('/');
  await page.getByPlaceholder('Enter city, area, or PIN code').fill('Bengaluru');
  await page.getByRole('button', { name: 'Search gyms' }).click();
  await expect(page).toHaveURL(/\/gyms\?q=Bengaluru/);
  await expect(page.locator('.gym-card')).toHaveCount(5);
  const filters = await openFilters(page);
  await filters.getByLabel('Sample monthly price', { exact: true }).selectOption('1500');
  await closeFilters(page);
  await expect(page.locator('.gym-card')).toHaveCount(1);
  await expect(page.locator('.gym-card')).toContainText('Everyday Club');
  await expect(page).toHaveURL(/price=1500/);
  await page.reload();
  await expect(page.locator('.gym-card')).toHaveCount(1);
  const restored = await openFilters(page);
  await expect(restored.getByLabel('Sample monthly price', { exact: true })).toHaveValue('1500');
  await restored.getByRole('button', { name: 'Reset filters' }).click();
  await closeFilters(page);
  await expect(page.locator('.gym-card')).toHaveCount(5);
  const second = await openFilters(page);
  await second.getByLabel('Showers', { exact: true }).check();
  await second.getByLabel('Free weights', { exact: true }).check();
  await closeFilters(page);
  await expect(page.locator('.gym-card')).toHaveCount(1);
  await expect(page.locator('.gym-card')).toContainText('Form Lab');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('demo details show unknown facts and unavailable trials; unknown IDs return real 404', async ({
  page,
  request,
}) => {
  await page.goto('/gyms?q=Bengaluru');
  await page.getByRole('link', { name: 'View details for Movement House — Demo' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Movement House — Demo');
  await expect(page).toHaveTitle('Movement House — Demo · FitConnect');
  await expect(
    page.getByText('Amenities not provided. Unknown does not mean unavailable.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Trial requests unavailable' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Directions unavailable' })).toBeDisabled();
  expect((await request.get('/gyms/demo-missing')).status()).toBe(404);
  await page.goto('/gyms/demo-missing');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('comparison limits three selections, survives URL refresh and removes rows accurately', async ({
  page,
  request,
}) => {
  await page.goto('/gyms?q=Bengaluru');
  const cards = page.locator('.gym-card');
  for (let index = 0; index < 3; index++)
    await cards
      .nth(index)
      .getByRole('checkbox', { name: /Compare/ })
      .check();
  await cards
    .nth(3)
    .getByRole('checkbox', { name: /Compare/ })
    .click();
  await expect(cards.nth(3).getByRole('checkbox', { name: /Compare/ })).not.toBeChecked();
  await expect(
    page.getByRole('status').filter({ hasText: 'You can compare up to 3 gyms.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Compare gyms', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('table')).toContainText('Price not provided');
  await expect(page.getByRole('table')).toContainText('Not provided');
  await page.reload();
  await expect(page.getByRole('table').locator('thead th')).toHaveCount(4);
  await page.getByRole('button', { name: 'Remove Form Lab — Demo from table' }).click();
  await expect(page.getByRole('table').locator('thead th')).toHaveCount(3);
  await expect(page).not.toHaveURL(/ids=demo-form-lab/);
  expect((await request.get('/gyms/compare?ids=demo-a,demo-b,demo-c,demo-d')).status()).toBe(400);
});

test('temporary favorites, sorting, empty results and map placeholder are honest', async ({
  page,
}) => {
  await page.goto('/gyms?q=Bengaluru&sort=price');
  await expect(page.locator('.gym-card').first()).toContainText('Everyday Club');
  const favorite = page.getByRole('button', { name: 'Save Everyday Club — Demo temporarily' });
  await favorite.click();
  await expect(
    page.getByRole('button', { name: 'Unsave Everyday Club — Demo temporarily' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Save Everyday Club — Demo temporarily' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Map preview', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The map comes next.' })).toBeVisible();
  await expect(page).toHaveURL(/view=map/);
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(page.locator('.gym-card')).toHaveCount(5);
  await page.goto('/gyms?q=Mumbai');
  await expect(
    page.getByRole('heading', { name: 'No demo gyms match your filters' }),
  ).toBeVisible();
  await page.goto('/gyms');
  await expect(
    page.getByRole('heading', { name: 'Where will you find your next step?' }),
  ).toBeVisible();
});

test('location permission is requested only on click, denial is recoverable, success never leaks coordinates', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let calls = 0;
    Object.defineProperty(window, 'locationCalls', { get: () => calls });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_success: unknown, error: (value: unknown) => void) => {
          calls++;
          error({ code: 1 });
        },
      },
    });
  });
  await page.goto('/');
  expect(await page.evaluate(() => Reflect.get(window, 'locationCalls'))).toBe(0);
  await page.getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Location could not be accessed.' }),
  ).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, 'locationCalls'))).toBe(1);
  await expect(page.getByPlaceholder('Enter city, area, or PIN code')).toBeEnabled();
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: (value: unknown) => void) =>
          success({ coords: { latitude: 12.123456, longitude: 77.123456 } }),
      },
    });
  });
  await page.getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Location permission received.' }),
  ).toBeVisible();
  expect(page.url()).not.toMatch(/lat=|lng=|12\.123456|77\.123456/);
  expect(await page.content()).not.toMatch(/12\.123456|77\.123456/);
});

test('sample directories filter specialties/formats and lead to explicitly unverified profiles', async ({
  page,
}) => {
  await page.goto('/trainers');
  await expect(page.locator('.professional-card')).toHaveCount(3);
  await page.getByLabel('Service format', { exact: true }).selectOption('Online');
  await expect(page.locator('.professional-card')).toHaveCount(2);
  await page.getByLabel('Specialty', { exact: true }).selectOption('Beginner fitness');
  await expect(page.locator('.professional-card')).toHaveCount(1);
  await page.getByRole('link', { name: 'View profile for Meera — sample profile' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Meera');
  await expect(
    page.getByRole('button', { name: 'Consultation requests unavailable' }),
  ).toBeDisabled();
  await page.goto('/dietitians');
  await expect(page.locator('.professional-card')).toHaveCount(2);
  await page.getByLabel('Search dietitians', { exact: true }).fill('No matching sample');
  await page.getByRole('button', { name: 'Search profiles' }).click();
  await expect(page.getByRole('heading', { name: 'No sample profiles match' })).toBeVisible();
});

test('all public information and resource links resolve without fabricated contacts', async ({
  page,
  request,
}) => {
  for (const path of [
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/for-gym-owners',
    '/resources',
    '/resources/choose-your-gym',
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text()).toContain('<h1');
  }
  await page.goto('/for-gym-owners');
  await expect(page.getByRole('button', { name: 'Owner onboarding coming soon' })).toBeDisabled();
});
