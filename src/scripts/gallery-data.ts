// What "Your eye" needs to know about every photograph, from /data/gallery.json. Fetched
// the first time something asks for it, so the gallery page itself stays light.

import type { EyePhoto } from '../utils/eye';

export interface GalleryPhoto extends Omit<EyePhoto, 'slug'> {
  title: string;
  src: string;
}

export interface GalleryData {
  total: number;
  swatches: { key: string; name: string; hex: string }[];
  photos: Record<string, GalleryPhoto>;
}

let pending: Promise<GalleryData> | null = null;

export function galleryData(): Promise<GalleryData> {
  pending ??= fetch('/data/gallery.json').then((r) => {
    if (!r.ok) throw new Error(`Gallery data: ${r.status}`);
    return r.json();
  });
  return pending;
}
