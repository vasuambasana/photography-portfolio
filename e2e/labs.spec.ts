import { expect, test } from './fixtures';

test('the switch turns Labs on across the site, and off again', async ({ page }) => {
  const colours = page.getByRole('group', { name: 'Filter photos by colour' });
  const toggle = page.getByRole('switch');

  await page.goto('/gallery/');
  await expect(colours).toBeHidden();

  await page.goto('/labs/');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(toggle).toHaveText(/Labs is on/);

  await page.goto('/gallery/');
  await expect(colours).toBeVisible();

  await page.goto('/labs/');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');

  await page.goto('/gallery/');
  await expect(colours).toBeHidden();
});

test('?labs=on is remembered and dropped from the address', async ({ page }) => {
  await page.goto('/labs/?labs=on');
  await expect(page).toHaveURL(/\/labs\/$/);
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
});
