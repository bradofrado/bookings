/**
 * Every place on the public site that shows a photo from the database.
 *
 * A `single` spot shows one photo, and a default photo while it is empty. A
 * `gallery` shows all of its visible photos, and nothing while it is empty.
 * The admin lists spots in this order, grouped by page.
 *
 * `photo_placements.spot` stores the keys, so renaming one needs a migration.
 */
export const photoSpots = [
  { key: 'home.hero', label: 'Home: main photo', page: 'Home', kind: 'single' },
  { key: 'home.intro', label: 'Home: introduction', page: 'Home', kind: 'single' },
  { key: 'home.style-1', label: 'Home: style, first photo', page: 'Home', kind: 'single' },
  { key: 'home.style-2', label: 'Home: style, second photo', page: 'Home', kind: 'single' },
  { key: 'home.couples', label: 'Home: couples', page: 'Home', kind: 'single' },
  { key: 'home.families', label: 'Home: families', page: 'Home', kind: 'single' },
  { key: 'home.portraits', label: 'Home: portraits', page: 'Home', kind: 'single' },
  { key: 'home.cta', label: 'Home: closing banner', page: 'Home', kind: 'single' },

  { key: 'portfolio.banner', label: 'Portfolio: banner', page: 'Portfolio', kind: 'single' },
  { key: 'portfolio.couples', label: 'Portfolio: couples', page: 'Portfolio', kind: 'single' },
  { key: 'portfolio.families', label: 'Portfolio: families', page: 'Portfolio', kind: 'single' },
  { key: 'portfolio.portraits', label: 'Portfolio: portraits', page: 'Portfolio', kind: 'single' },

  { key: 'couples.gallery', label: 'Couples gallery', page: 'Couples', kind: 'gallery' },

  { key: 'families.gallery', label: 'Families gallery', page: 'Families', kind: 'gallery' },

  { key: 'portraits.individuals', label: 'Portraits: individuals', page: 'Portraits', kind: 'gallery' },
  { key: 'portraits.graduates', label: 'Portraits: graduates', page: 'Portraits', kind: 'gallery' },
  { key: 'portraits.brand', label: 'Portraits: brand', page: 'Portraits', kind: 'gallery' },

  { key: 'pricing.banner', label: 'Pricing: banner', page: 'Pricing', kind: 'single' },
  { key: 'pricing.couples', label: 'Pricing: couples', page: 'Pricing', kind: 'single' },
  { key: 'pricing.families', label: 'Pricing: families', page: 'Pricing', kind: 'single' },
  { key: 'pricing.portraits', label: 'Pricing: portraits', page: 'Pricing', kind: 'single' },
  { key: 'pricing.cta', label: 'Pricing: closing banner', page: 'Pricing', kind: 'single' },

  { key: 'about.banner', label: 'About: banner', page: 'About', kind: 'single' },
  { key: 'about.portrait', label: 'About: portrait', page: 'About', kind: 'single' },
  { key: 'about.personal', label: 'About: personal photos', page: 'About', kind: 'gallery' },

  { key: 'contact.banner', label: 'Contact: banner', page: 'Contact', kind: 'single' },
] as const satisfies readonly {
  key: string;
  label: string;
  page: string;
  kind: 'single' | 'gallery';
}[];

export type PhotoSpot = (typeof photoSpots)[number];
export type PhotoSpotKey = PhotoSpot['key'];
export type SingleSpotKey = Extract<PhotoSpot, { kind: 'single' }>['key'];
export type GallerySpotKey = Extract<PhotoSpot, { kind: 'gallery' }>['key'];

export const gallerySpots = photoSpots.filter((spot) => spot.kind === 'gallery');

export function isGallerySpotKey(key: unknown): key is GallerySpotKey {
  return gallerySpots.some((spot) => spot.key === key);
}
