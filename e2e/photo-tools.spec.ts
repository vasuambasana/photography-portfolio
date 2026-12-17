import { expect, test } from './fixtures';

// Every test starts with Labs off (playwright.config.ts): these are part of the site now.
const PHOTO = '/photo/vista-of-the-high-desert/';

test('the postcard takes a note on the back and can be saved', async ({ page }) => {
  await page.goto(PHOTO);
  await page.getByRole('button', { name: 'Postcard' }).click();
  const dialog = page.getByRole('dialog', { name: /^Cards of/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Front' })).toHaveAttribute('aria-pressed', 'true');

  await dialog.getByLabel('Write on the back').fill('Cold up here.');
  await expect(dialog.getByRole('button', { name: 'Back' })).toHaveAttribute('aria-pressed', 'true');

  const download = page.waitForEvent('download');
  await dialog.getByText('Save image').click();
  expect((await download).suggestedFilename()).toBe('vista-of-the-high-desert-postcard.jpg');
});

test('V opens the viewfinder and Escape puts it away', async ({ page }) => {
  await page.goto(PHOTO);
  const button = page.getByRole('button', { name: /^Viewfinder/ });
  await page.keyboard.press('v');
  await expect(page.locator('.viewfinder')).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('Escape');
  await expect(page.locator('.viewfinder')).toHaveCount(0);
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('holding the photograph brings up the loupe, not the lightbox', async ({ page }) => {
  await page.goto(PHOTO);
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.locator('#vt-photo').hover();
  await page.mouse.down();
  await expect(page.locator('.loupe')).toBeVisible();
  await page.mouse.up();
  await expect(page.locator('.loupe')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: /^Image viewer/ })).toHaveCount(0);
});

test('the page takes its accent from the photograph, in both themes', async ({ page }) => {
  const accent = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-text-accent').trim());
  const dark = (on: boolean) => page.evaluate((v) => document.documentElement.classList.toggle('dark', v), on);

  await page.goto('/gallery/');
  await dark(false);
  const siteLight = await accent();
  await dark(true);
  const siteDark = await accent();

  await page.goto('/photo/crimson-ascent/');
  await dark(false);
  expect(await accent()).not.toBe(siteLight);
  await dark(true);
  expect(await accent()).not.toBe(siteDark);
});

test('a colour rhyme leads to another photograph', async ({ page }) => {
  await page.goto(PHOTO);
  await page.getByRole('region', { name: 'Colour rhyme' }).getByRole('link').click();
  await expect(page).toHaveURL(/\/photo\/[^/]+\/?$/);
  await expect(page).not.toHaveURL(new RegExp(PHOTO));
});
