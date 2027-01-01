import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { photoSpots } from './spots';

describe('photoSpots', () => {
  it('has no key or label twice', () => {
    expect(new Set(photoSpots.map((spot) => spot.key)).size).toBe(photoSpots.length);
    expect(new Set(photoSpots.map((spot) => spot.label)).size).toBe(photoSpots.length);
  });

  it('has keys that fit the spot column', () => {
    for (const { key } of photoSpots) expect(key.length).toBeLessThanOrEqual(100);
  });
});

it('has the default photo', () => {
  expect(existsSync('public/images/default-photo.jpg')).toBe(true);
});
