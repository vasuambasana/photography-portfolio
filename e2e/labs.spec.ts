import { expect, test } from './fixtures';

test('the switch turns Labs on across the site, and off again', async ({ page }) => {
  // The games are still an experiment: with Labs off, /play only says so.
  const game = page.getByRole('button', { name: 'Check my guess' });
  const gate = page.getByRole('heading', { name: /still an experiment/ });
  const toggle = page.getByRole('switch');

  await page.goto('/play/');
  await expect(gate).toBeVisible();
  await expect(game).toBeHidden();

  await page.goto('/labs/');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(toggle).toHaveText(/Labs is on/);

  await page.goto('/play/');
  await expect(game).toBeVisible();
  await expect(gate).toBeHidden();

  await page.goto('/labs/');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'false');

  await page.goto('/play/');
  await expect(gate).toBeVisible();
});

test('?labs=on is remembered and dropped from the address', async ({ page }) => {
  await page.goto('/labs/?labs=on');
  await expect(page).toHaveURL(/\/labs\/$/);
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
});
