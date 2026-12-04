import { expect, test, type Page } from '@playwright/test';

/** Fixed place and time make the sky deterministic. Greenwich, 2026-06-21 18:00 UTC: Sun and Moon up. */
const GREENWICH = { latitude: 51.4778, longitude: -0.0015 };
const FIXED_TIME = new Date('2026-06-21T18:00:00Z');

async function skyPixels(page: Page): Promise<Buffer> {
  return page.locator('#sky').screenshot();
}

test('loads, renders the sky, drag moves the view, no console errors', async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(GREENWICH);
  await page.clock.setFixedTime(FIXED_TIME);

  await page.goto('/');

  // Permission was already granted, so the location is picked up without a prompt.
  await expect(page.getByRole('status')).toHaveText('Drag to look around');
  await expect(page.getByText('51.48° N, 0.00° W')).toBeVisible();
  await expect(page.locator('#sky')).toBeVisible();
  await expect(page.getByText(/WebGL is unavailable/)).toHaveCount(0);

  const before = await skyPixels(page);
  const box = await page.locator('#sky').boundingBox();
  if (!box) throw new Error('canvas has no size');
  const y = box.y + box.height * 0.6;
  await page.mouse.move(box.x + box.width * 0.3, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, y, { steps: 8 });
  await page.mouse.up();
  const after = await skyPixels(page);
  expect(after.equals(before)).toBe(false);

  expect(errors).toEqual([]);
});

test('denied location shows the manual form, and coordinates can be typed', async ({ page }) => {
  await page.clock.setFixedTime(FIXED_TIME);
  await page.goto('/');
  // No permission granted: nothing is asked on load, a sheet explains instead.
  await expect(page.getByRole('heading', { name: 'Where are you?' })).toBeVisible();
  await page.getByRole('button', { name: 'Enter coordinates' }).click();
  await page.getByLabel('Latitude (°)').fill('-33,87');
  await page.getByLabel('Longitude (°)').fill('151.21');
  await page.getByRole('button', { name: 'Show the sky' }).click();
  await expect(page.getByText('33.87° S, 151.21° E')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Where are you?' })).toHaveCount(0);
});
