import { expect, test } from './fixtures';

// What the site works out about a visit, all of it in the visitor's own browser.
const CARDS = '#portfolio-grid > [data-category]';

test('picking a colour shows the photographs that hold it', async ({ page }) => {
  await page.goto('/gallery/');
  const total = await page.locator(CARDS).count();
  const swatch = page.getByRole('group', { name: 'Filter photos by colour' }).getByRole('button').first();
  const count = Number((await swatch.getAttribute('aria-label'))!.match(/\((\d+)\)$/)![1]);
  expect(count).toBeLessThan(total);

  await swatch.click();
  await expect(swatch).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`${CARDS}:visible`)).toHaveCount(count);
  await swatch.click();
  await expect(page.locator(`${CARDS}:visible`)).toHaveCount(total);
});

test('the gallery remembers what was opened, until told to forget', async ({ page }) => {
  const progress = page.locator('#seen-progress');
  await page.goto('/gallery/');
  await expect(progress).toBeHidden();

  await page.goto('/photo/vista-of-the-high-desert/');
  await page.goto('/gallery/');
  await expect(progress).toHaveText(/^You've seen 1 of \d+$/);
  await expect(page.locator('[data-slug="vista-of-the-high-desert"] .card-badge')).toHaveText('Seen');

  await page.goto('/privacy/');
  await page.getByRole('button', { name: 'Forget what I have seen' }).click();
  await page.goto('/gallery/');
  await expect(progress).toBeHidden();
});

test('Your eye asks for six photographs, then describes them', async ({ page }) => {
  await page.goto('/gallery/');
  const open = page.getByRole('button', { name: /^Your eye/ });
  const dialog = page.getByRole('dialog', { name: 'Your eye' });
  await open.click();
  await expect(dialog.getByText('Open 6 more photographs first.')).toBeVisible();

  await page.evaluate((cards) => {
    const slugs = [...document.querySelectorAll<HTMLElement>(cards)].slice(0, 6).map((c) => c.dataset.slug);
    localStorage.setItem('seen', JSON.stringify(slugs));
  }, CARDS);
  await page.reload();
  await open.click();
  await expect(dialog.getByText(/^You've opened 6 of my \d+ photographs\.$/)).toBeVisible();
  await expect(dialog.locator('[data-eye-photos] li')).toHaveCount(6);
  await expect(dialog.getByText('Save image')).toBeVisible();

  // What a visitor has looked at stays out of Clarity's recordings.
  for (const el of [dialog, page.locator('#seen-progress'), page.locator('.card-badge').first()])
    await expect(el).toHaveAttribute('data-clarity-mask', 'true');
});

test('the home page leads with night photographs only after dark', async ({ page }) => {
  const note = page.getByText("It's night where you are");
  await page.clock.setFixedTime(new Date(2026, 11, 16, 13));
  await page.goto('/');
  await expect(note).toBeHidden();

  await page.clock.setFixedTime(new Date(2026, 11, 16, 22));
  await page.reload();
  await expect(note).toBeVisible();
  const night = await page.evaluate(() => {
    const pool = JSON.parse(document.getElementById('hero-pool')!.textContent!);
    const { orientation, index } = (window as unknown as { __hero: { orientation: string; index: number } }).__hero;
    return pool[orientation][index].night;
  });
  expect(night).toBe(true);
});
