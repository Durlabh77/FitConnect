import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('representative widths keep discovery, detail and comparison usable without page overflow', async ({
  page,
}, testInfo) => {
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    for (const path of [
      '/',
      '/gyms?q=Bengaluru',
      '/gyms/demo-form-lab',
      '/gyms/compare?ids=demo-form-lab,demo-movement-house,demo-her-space',
    ]) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        `${path} at ${width}`,
      ).toBe(true);
      if (testInfo.project.name === 'desktop' && (width === 360 || width === 1440))
        await page.screenshot({
          path: `.local/artifacts/m3-${path === '/' ? 'home' : path.includes('compare') ? 'compare' : path.includes('demo-form') ? 'detail' : 'discovery'}-${width}.png`,
          fullPage: path !== '/',
        });
    }
  }
});

test('automated accessibility checks cover homepage, discovery, details, comparison and directories', async ({
  page,
}) => {
  test.setTimeout(120000);
  for (const path of [
    '/',
    '/gyms?q=Bengaluru',
    '/gyms/demo-form-lab',
    '/gyms/compare?ids=demo-form-lab,demo-movement-house',
    '/trainers',
    '/dietitians',
  ]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      path,
    ).toEqual([]);
  }
});
