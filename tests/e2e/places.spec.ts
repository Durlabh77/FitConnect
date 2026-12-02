import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync } from 'node:fs';
const origin = 'http://127.0.0.1:4177';
test('M4 lazy SDK adapter reuses its map, synchronizes markers and disposes listeners using a local SDK double', async ({
  page,
}) => {
  const bundle = readdirSync('apps/web/build/client/assets').find((file) =>
    /^google-maps-.*\.js$/.test(file),
  );
  expect(bundle).toBeTruthy();
  let scripts = 0;
  await page.route('https://maps.googleapis.com/maps/api/js?**', (route) => {
    scripts++;
    return route.fulfill({
      contentType: 'application/javascript',
      body: 'window.fitConnectMapsReady()',
    });
  });
  await page.goto(origin);
  const result = await page.evaluate(async (file) => {
    const probe = { maps: 0, bounds: 0, removed: 0, selected: '', pan: 0, authFailures: 0 };
    class MapDouble {
      constructor() {
        probe.maps++;
      }
      fitBounds() {
        probe.bounds++;
      }
      panTo() {
        probe.pan++;
      }
    }
    class BoundsDouble {
      extend() {}
    }
    const instances: MarkerDouble[] = [];
    class MarkerDouble extends HTMLElement {
      map: object | null = null;
      zIndex = 0;
      listener = () => {};
      constructor(options: Record<string, unknown>) {
        super();
        this.map = options.map as object;
        instances.push(this);
      }
      addListener(_name: string, fn: () => void) {
        this.listener = fn;
        return {
          remove: () => {
            probe.removed++;
          },
        };
      }
    }
    class PinDouble extends HTMLElement {
      background = '';
      glyphColor = '';
    }
    customElements.define('fit-test-marker', MarkerDouble);
    customElements.define('fit-test-pin', PinDouble);
    Reflect.set(window, 'google', {
      maps: {
        importLibrary: async (name: string) =>
          name === 'maps'
            ? { Map: MapDouble, LatLngBounds: BoundsDouble }
            : { AdvancedMarkerElement: MarkerDouble, PinElement: PinDouble },
      },
    });
    const { createGoogleMap } = await import('/assets/' + file);
    const node = document.createElement('div');
    document.body.append(node);
    const gyms = [
      { id: 'g:first', name: 'Synthetic first', point: { lat: 28, lng: 76 } },
      { id: 'g:second', name: 'Synthetic second', point: { lat: 28.1, lng: 76.1 } },
    ];
    const nonce =
      document.querySelector('script[nonce]')?.getAttribute('nonce') ||
      (document.querySelector('script[nonce]') as HTMLScriptElement | null)?.nonce ||
      '';
    const handle = await createGoogleMap(
      node,
      'offline-public-test-key',
      'offline-map-id',
      nonce,
      gyms,
      null,
      (id: string) => {
        probe.selected = id;
      },
      () => {
        probe.authFailures++;
      },
    );
    instances[0]!.listener();
    handle.select('g:first');
    const highlighted = instances[0]!.getAttribute('data-selected');
    handle.update(gyms, null);
    handle.select('g:second');
    Reflect.get(window, 'gm_authFailure')();
    handle.destroy();
    return {
      ...probe,
      highlighted,
      detached: instances.every((marker) => marker.map === null),
      nonce: Boolean(nonce),
    };
  }, bundle!);
  expect(scripts).toBe(1);
  expect(result).toMatchObject({
    maps: 1,
    bounds: 2,
    removed: 4,
    selected: 'g:first',
    highlighted: 'true',
    detached: true,
    nonce: true,
    authFailures: 1,
  });
});
async function chooseArea(page: Page) {
  await page.goto(origin + '/gyms?mode=google&q=Rewari');
  await expect(
    page.getByRole('button', { name: /Rewari, Haryana, India — TEST AREA/ }),
  ).toBeVisible({ timeout: 10000 });
  await page.getByRole('button', { name: /Rewari, Haryana, India — TEST AREA/ }).click();
  await expect(page.locator('.external-gym-card')).toHaveCount(4);
}
async function filters(page: Page) {
  const trigger = page.getByRole('button', { name: 'Result filters', exact: true });
  if (await trigger.isVisible()) {
    await trigger.click();
    return page.getByRole('dialog', { name: 'Live result filters' });
  }
  return page.getByRole('complementary', { name: 'Live result filters' });
}
async function closeFilters(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Live result filters' });
  if (await dialog.isVisible())
    await dialog.getByRole('button', { name: 'Show real results' }).click();
}

test('M4 manual location choice, returned-data filters and synchronized test markers work end to end', async ({
  page,
}, info) => {
  const errors: string[] = [],
    external: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', (request) => {
    if (!request.url().startsWith(origin)) external.push(request.url());
  });
  await page.goto(origin);
  await page.getByPlaceholder('Enter city, area, or PIN code').fill('Rewari, Haryana');
  await page.getByRole('button', { name: 'Search gyms' }).click();
  await expect(page).toHaveURL(/mode=google/);
  await page.getByRole('button', { name: /Rewari, Haryana, India — TEST AREA/ }).click();
  await expect(page.locator('.external-gym-card')).toHaveCount(4);
  await expect(
    page.getByText(
      'TEST FIXTURE RESULTS — synthetic provider HTTP responses, not actual Google listings',
    ),
  ).toBeVisible();
  const panel = await filters(page);
  await panel.getByLabel('Provider rating', { exact: true }).selectOption('4.5');
  await panel.getByLabel('Sort returned results', { exact: true }).selectOption('rating');
  await closeFilters(page);
  await expect(page.locator('.external-gym-card')).toHaveCount(2);
  await expect(page.locator('.external-gym-card').first()).toHaveAttribute(
    'id',
    'live-card-fixture-east',
  );
  await page.getByRole('button', { name: 'Load map view' }).click();
  await expect(page.getByText('TEST MAP · No Google tiles or live locations')).toBeVisible();
  await page.getByRole('button', { name: 'Test marker: East Gym — HTTP TEST' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Selected: East Gym — HTTP TEST' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(page.locator('#live-card-fixture-east')).toHaveClass(/selected-gym/);
  await page
    .locator('#live-card-fixture-north')
    .getByRole('button', { name: 'Select North Gym — HTTP TEST on map' })
    .click();
  await page.getByRole('button', { name: 'Load map view' }).click();
  await expect(
    page.getByRole('button', { name: 'Test marker: North Gym — HTTP TEST' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `.local/artifacts/m4-test-map-${info.project.name}.png`,
    fullPage: true,
  });
});

test('M4 browser location failures retain manual search and the proxy rejects unsafe inputs', async ({
  page,
  request,
}) => {
  for (const code of [1, 2, 3]) {
    await page.addInitScript((failureCode) => {
      Object.defineProperty(navigator, 'geolocation', {
        value: {
          getCurrentPosition: (_success: unknown, failure: (error: { code: number }) => void) =>
            failure({ code: failureCode }),
        },
        configurable: true,
      });
    }, code);
    await page.goto(origin);
    await page.getByRole('button', { name: 'Use my location', exact: true }).click();
    await expect(
      page.getByText(
        code === 1
          ? /Permission was denied/
          : code === 3
            ? /location request timed out/
            : /Browser location is unavailable/,
      ),
    ).toBeVisible();
    await expect(page.getByPlaceholder('Enter city, area, or PIN code')).toBeEnabled();
  }
  const denied = await request.post(origin + '/resources/discovery', {
    headers: { Origin: 'https://unapproved.example' },
    data: { operation: 'resolve', query: 'Rewari' },
  });
  expect(denied.status()).toBe(403);
  const invalid = await request.post(origin + '/resources/discovery', {
    headers: { Origin: origin },
    data: { operation: 'nearby', lat: 91, lng: 1, radius: 5000 },
  });
  expect(invalid.status()).toBe(400);
  const params = await request.get('http://127.0.0.1:4102/api/gyms/nearby?lat=1&lng=1&radius=1234');
  expect(params.status()).toBe(400);
  await page.goto(origin + '/gyms?mode=google&q=Rewari&radius=1234');
  await expect(page.getByRole('alert').filter({ hasText: 'Unsupported radius' })).toBeVisible();
  await expect(page.locator('.external-gym-card')).toHaveCount(0);
  await chooseArea(page);
  await page.route('**/resources/maps-config', (route) =>
    route.fulfill({ json: { enabled: false, test: false, key: '', mapId: '' } }),
  );
  await page.getByRole('button', { name: 'Load map view' }).click();
  await expect(page.getByRole('heading', { name: 'Map is not connected yet' })).toBeVisible();
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(page.locator('.external-gym-card')).toHaveCount(4);
});

test('M4 geolocation is explicit, coordinates remain out of browser URLs and current nearby results load', async ({
  page,
}) => {
  const urls: string[] = [],
    bodies: string[] = [];
  page.on('request', (request) => {
    urls.push(request.url());
    if (request.url().includes('/resources/discovery')) bodies.push(request.postData() ?? '');
  });
  await page.addInitScript(() => {
    let calls = 0;
    Object.defineProperty(window, 'geoTestCalls', { get: () => calls });
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (success: (value: unknown) => void) => {
          calls++;
          success({ coords: { latitude: 28.123456, longitude: 76.654321 } });
        },
      },
      configurable: true,
    });
  });
  await page.goto(origin);
  expect(await page.evaluate(() => Reflect.get(window, 'geoTestCalls'))).toBe(0);
  await page.getByRole('button', { name: 'Use my location', exact: true }).click();
  await expect(page.locator('.external-gym-card')).toHaveCount(4);
  expect(await page.evaluate(() => Reflect.get(window, 'geoTestCalls'))).toBe(1);
  expect(urls.join(' ')).not.toMatch(/28\.123456|76\.654321|[?&]lat=|[?&]lng=/);
  expect(page.url()).toContain('location=current');
  expect(bodies.some((body) => body.includes('28.123456'))).toBe(true);
  expect(await page.content()).not.toMatch(/28\.123456|76\.654321/);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  const panel = await filters(page);
  const request = page.waitForRequest(
    (request) =>
      request.url().endsWith('/resources/discovery') &&
      request.postData()?.includes('10000') === true,
  );
  await panel.getByLabel('Search radius', { exact: true }).selectOption('10000');
  await request;
  await closeFilters(page);
  await expect(page.locator('.external-gym-card')).toHaveCount(4);
});

test('M4 current details, missing fields, photo author attribution and max-three source-safe comparison work', async ({
  page,
}) => {
  await page.route('https://lh3.googleusercontent.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="160"><rect width="300" height="160" fill="#182c25"/><text x="20" y="80" fill="white">Synthetic photo test</text></svg>',
    }),
  );
  await chooseArea(page);
  await page
    .locator('#live-card-fixture-north')
    .getByRole('link', { name: 'View details' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('North Gym — HTTP TEST');
  await expect(page.getByText('This is not a verified FitConnect partner.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Trial requests unavailable' })).toBeDisabled();
  await page.getByRole('button', { name: 'Load provider photo' }).click();
  await expect(page.locator('.provider-photo')).toBeVisible();
  await expect(page.getByText('Synthetic test author', { exact: true })).toBeVisible();
  await chooseArea(page);
  for (let index = 0; index < 3; index++)
    await page
      .locator('.external-gym-card')
      .nth(index)
      .getByRole('checkbox', { name: /Compare/ })
      .check();
  await page
    .locator('.external-gym-card')
    .nth(3)
    .getByRole('checkbox', { name: /Compare/ })
    .click();
  await expect(
    page
      .locator('.external-gym-card')
      .nth(3)
      .getByRole('checkbox', { name: /Compare/ }),
  ).not.toBeChecked();
  await page.getByRole('link', { name: 'Compare gyms', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('table')).toContainText('Not available');
  await page.reload();
  await expect(page.getByRole('table').locator('thead th')).toHaveCount(4);
  await page
    .getByRole('button', { name: 'Remove North Gym — HTTP TEST from real comparison' })
    .click();
  await expect(page.getByRole('table').locator('thead th')).toHaveCount(3);
  await page.goto(origin + '/gyms/compare?ids=g:fixture-north,g:missing-place');
  await expect(page.getByRole('table')).toContainText('Place no longer available');
});

test('M4 Text Search pagination, empty, quota and missing live credentials are honest', async ({
  page,
  request,
}) => {
  await page.goto(origin + '/gyms?mode=google&method=text&q=Rewari');
  await expect(page.locator('.external-gym-card')).toHaveCount(2);
  await page.getByRole('button', { name: 'Load next provider page' }).click();
  await expect(page.locator('.external-gym-card')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Load next provider page' })).toHaveCount(0);
  await page.goto(origin + '/gyms?mode=google&method=text&q=empty');
  await expect(
    page.getByRole('heading', { name: 'No gyms match the returned results' }),
  ).toBeVisible();
  await page.goto(origin + '/gyms?mode=google&method=text&q=quota');
  await expect(page.getByRole('heading', { name: 'Real discovery is unavailable' })).toBeVisible();
  await expect(page.getByText(/discovery request limit has been reached/)).toBeVisible();
  await expect(page.locator('.external-gym-card')).toHaveCount(0);
  await page.goto('http://127.0.0.1:4173/gyms?mode=google&q=Rewari');
  await expect(page.getByRole('heading', { name: 'Real discovery is unavailable' })).toBeVisible();
  await expect(page.getByText(/Real discovery is not connected yet/)).toBeVisible();
  await expect(page.locator('.gym-card')).toHaveCount(0);
  await expect
    .poll(
      async () =>
        (await request.get('http://127.0.0.1:4102/api/locations/resolve?q=Rewari')).status(),
      { timeout: 5000, intervals: [1000] },
    )
    .toBe(200);
});

test('M4 result and map views pass responsive/keyboard and automated accessibility checks', async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await chooseArea(page);
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
  ).toEqual([]);
  await page.getByRole('button', { name: 'Load map view' }).click();
  await expect(page.getByText('TEST MAP · No Google tiles or live locations')).toBeVisible();
  await page.setViewportSize({ width: info.project.name === 'mobile' ? 360 : 1440, height: 950 });
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.screenshot({
    path: `.local/artifacts/m4-discovery-${info.project.name}.png`,
    fullPage: true,
  });
});
