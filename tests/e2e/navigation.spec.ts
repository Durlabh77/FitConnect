import { expect, test } from '@playwright/test';

test('premium homepage is server rendered, honest and uses working local image assets', async ({
  page,
  request,
}, testInfo) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('Live discovery is not connected');
  expect(html).toContain('Demo listings');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('perfect gym.');
  await expect(page.getByPlaceholder('Enter city, area, or PIN code')).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Search gyms' })).toBeEnabled();
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page
        .locator('img')
        .evaluateAll((images) =>
          images.every(
            (image) =>
              (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0,
          ),
        ),
    )
    .toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({
    path: `.local/artifacts/m3-home-full-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test('navigation drawer traps focus, supports Escape and closes after route changes', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  if (testInfo.project.name === 'mobile') {
    const trigger = page.getByRole('button', { name: 'Open navigation' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Navigation' });
    await expect(dialog).toBeVisible();
    for (let step = 0; step < 10; step++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(
        true,
      );
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await dialog.getByRole('link', { name: 'Find trainers' }).click();
    await expect(dialog).toBeHidden();
  } else
    await page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'Find trainers' })
      .click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('trainer');
  await expect(page.getByText('Not verified · Fictional example').first()).toBeVisible();
});

test('account forms remain unavailable and preview links work', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Email address')).toBeDisabled();
  await expect(page.getByLabel('Password', { exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Login not enabled' })).toBeDisabled();
  await page.getByRole('link', { name: 'View registration preview' }).click();
  await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();
  await expect(page.getByLabel('Name', { exact: true })).toBeDisabled();
});

test('production excludes synthetic listings/profiles and diagnostics while marketing stays available', async ({
  request,
  page,
}) => {
  for (const path of [
    '/dev/diagnostics',
    '/resources/system-status',
    '/dev/diagnostics?APP_ENV=local',
  ])
    expect((await request.get(`http://127.0.0.1:4175${path}`)).status()).toBe(404);
  await page.goto('http://127.0.0.1:4175');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('perfect gym.');
  await expect(page.getByRole('link', { name: 'Development diagnostics' })).toHaveCount(0);
  expect(await page.content()).not.toContain('Form Lab — Demo');
  await page.goto('http://127.0.0.1:4175/gyms?q=Bengaluru');
  await expect(page.getByRole('heading', { name: 'Real discovery is unavailable' })).toBeVisible();
  await expect(page.locator('.gym-card')).toHaveCount(0);
  await page.goto('http://127.0.0.1:4175/trainers');
  await expect(page.locator('.professional-card')).toHaveCount(0);
  expect((await request.get('http://127.0.0.1:4175/professionals/sample-arjun')).status()).toBe(
    404,
  );
});
