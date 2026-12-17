import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * `test` with every request to another site blocked. Google Analytics and Clarity load on
 * every page whatever the hostname, so without this each run would count as real visits.
 * Import `test` from here, never from '@playwright/test'.
 */
export const test = base.extend<{ stayLocal: void }>({
  stayLocal: [
    async ({ context, baseURL }, use) => {
      const origin = new URL(baseURL!).origin;
      await context.route(
        (url) => /^https?:$/.test(url.protocol) && url.origin !== origin,
        (route) => route.abort()
      );
      await use();
    },
    { auto: true },
  ],
});

/** Opens the photo on a photo page in the lightbox and returns the dialog. */
export async function openLightbox(page: Page) {
  // Until React takes over the island, a click on the photo does nothing.
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.locator('#vt-photo').click();
  const dialog = page.getByRole('dialog', { name: /^Image viewer/ });
  await expect(dialog).toBeVisible();
  return dialog;
}

export { expect };
