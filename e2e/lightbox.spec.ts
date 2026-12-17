import { expect, openLightbox, test } from './fixtures';

const PHOTO = '/photo/vista-of-the-high-desert/';

test('opens from the photograph and closes with Escape', async ({ page }) => {
  await page.goto(PHOTO);
  const dialog = await openLightbox(page);
  await expect(dialog.getByRole('button', { name: 'Close image viewer' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`${PHOTO}$`));
});

test('closes with the close button', async ({ page }) => {
  await page.goto(PHOTO);
  const dialog = await openLightbox(page);
  await dialog.getByRole('button', { name: 'Close image viewer' }).click();
  await expect(dialog).toBeHidden();
});

test('steps through photographs with the buttons and arrow keys', async ({ page }) => {
  await page.goto(PHOTO);
  const dialog = await openLightbox(page);
  const counter = dialog.getByText(/^\d+ \/ \d+$/);
  const start = await counter.innerText();

  await dialog.getByRole('button', { name: 'Next image' }).click();
  await expect(counter).not.toHaveText(start);
  await page.keyboard.press('ArrowLeft');
  await expect(counter).toHaveText(start);
});

test('closing on another photograph goes to its page', async ({ page }) => {
  await page.goto(PHOTO);
  const dialog = await openLightbox(page);
  const image = dialog.locator('img');
  const firstAlt = (await image.getAttribute('alt'))!;

  await page.keyboard.press('ArrowRight');
  await expect(image).not.toHaveAttribute('alt', firstAlt);
  const nextAlt = (await image.getAttribute('alt'))!;

  await page.keyboard.press('Escape');
  await expect(page).not.toHaveURL(new RegExp(PHOTO));
  await expect(page).toHaveURL(/\/photo\/[^/]+\/?$/);
  await expect(page.locator('#vt-photo')).toHaveAttribute('alt', nextAlt);
});
