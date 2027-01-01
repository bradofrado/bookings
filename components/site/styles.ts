import type { SitePhoto } from './types';

/** The ivory gap keeps the charcoal ring visible on dark photos too. */
export const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-charcoal focus-visible:ring-offset-4 focus-visible:ring-offset-brand-ivory';

/**
 * How much wider than its box a photo is drawn when it is cropped to fill it.
 * `boxRatio` is the width of the box divided by its height.
 */
export function coverScale(photo: SitePhoto, boxRatio: number) {
  return Math.max(1, photo.width / photo.height / boxRatio);
}
