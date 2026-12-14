import type { ImageMetadata } from 'astro';

/**
 * Aspect ratio (width / height) of an imported photo, read without shipping its original.
 *
 * In Astro 4, reading any property of an imported image during the build tells Astro the
 * original file is used, so it copies the full-size JPEG into `dist/_astro/`. Nothing
 * links to those copies, yet they were 128MB of every deploy, and the originals were
 * public at hashed URLs. Astro's proxy hands back `clone` without marking anything; it is
 * how `getImage()` reads the same object. Outside the build, `clone` doesn't exist and
 * the plain object is read directly.
 *
 * Read photo dimensions through here, never as `image.width` in a page.
 */
export function aspectRatio(image: ImageMetadata): number {
  const plain = (image as ImageMetadata & { clone?: ImageMetadata }).clone ?? image;
  return plain.width / plain.height;
}
