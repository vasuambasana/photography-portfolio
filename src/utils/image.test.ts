import { describe, expect, it } from 'vitest';
import type { ImageMetadata } from 'astro';
import { aspectRatio } from './image';

const meta = { src: '/x.jpg', width: 1600, height: 1000, format: 'jpg' } as ImageMetadata;

describe('aspectRatio', () => {
  it('reads a plain image object', () => {
    expect(aspectRatio(meta)).toBe(1.6);
  });

  // Mirrors Astro's build-time proxy: any property read except `clone` marks the
  // original as used, which ships the full-size file.
  it('reads through clone without touching the proxy', () => {
    const touched: string[] = [];
    const proxy = new Proxy(meta, {
      get(target, name) {
        if (name === 'clone') return structuredClone(target);
        touched.push(String(name));
        return target[name as keyof ImageMetadata];
      },
    });
    expect(aspectRatio(proxy)).toBe(1.6);
    expect(touched).toEqual([]);
  });
});
