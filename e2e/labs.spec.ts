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

test.describe('with no choice stored', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('Labs is off', async ({ page }) => {
    await page.goto('/labs/');
    await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  // iOS shows its motion prompt when this is called.
  test('motion access is only asked for with Labs on', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { asked: number };
      w.asked = 0;
      Object.assign(DeviceMotionEvent, {
        requestPermission: async () => {
          w.asked++;
          return 'denied';
        },
      });
    });
    const asked = () => page.evaluate(() => (window as unknown as { asked: number }).asked);
    const link = page.locator('#hero-link');
    const another = async () => {
      const before = await link.innerText();
      await page.getByRole('button', { name: 'Show another photograph' }).tap();
      await expect(link).not.toHaveText(before);
    };

    await page.goto('/');
    await another();
    expect(await asked()).toBe(0);

    await page.goto('/?labs=on');
    await another();
    expect(await asked()).toBe(1);
  });
});
