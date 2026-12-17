import { expect, openLightbox, test } from './fixtures';

const CARDS = '#portfolio-grid > [data-category]';

test('a category shows only its own photographs', async ({ page }) => {
  await page.goto('/gallery/');
  const visible = page.locator(`${CARDS}:visible`);
  const total = await page.locator(CARDS).count();
  const night = await page.locator('#portfolio-grid > [data-category="night"]').count();
  expect(night).toBeGreaterThan(0);
  expect(night).toBeLessThan(total);
  await expect(visible).toHaveCount(total);

  const nightButton = page.getByRole('button', { name: 'night', exact: true });
  const allButton = page.getByRole('button', { name: 'All', exact: true });

  await nightButton.click();
  await expect(visible).toHaveCount(night);
  await expect(page.locator(`${CARDS}:not([data-category="night"]):visible`)).toHaveCount(0);
  await expect(nightButton).toHaveAttribute('aria-pressed', 'true');
  await expect(allButton).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/\?filter=night$/);

  await allButton.click();
  await expect(visible).toHaveCount(total);
  await expect(page).toHaveURL(/\/gallery\/$/);
});

test('a link with ?filter= opens on that category', async ({ page }) => {
  await page.goto('/gallery/?filter=street');
  await expect(page.getByRole('button', { name: 'street', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`${CARDS}:not([data-category="street"]):visible`)).toHaveCount(0);
  await expect(page.locator(`${CARDS}:visible`).first()).toBeVisible();
});

// The filter is shared by the grid, the photo page and the lightbox. They have drifted
// apart before, so follow it the whole way through.
test('the filter follows the visitor into the photo page and lightbox', async ({ page }) => {
  await page.goto('/gallery/?filter=night');
  const night = await page.locator('#portfolio-grid > [data-category="night"]').count();

  await page.locator(`${CARDS}:visible [data-photo-link]`).first().click();
  await expect(page).toHaveURL(/\/photo\/[^/?]+\/?\?filter=night$/);

  const dialog = await openLightbox(page);
  await expect(dialog.getByText(`1 / ${night}`, { exact: true })).toBeVisible();
});
