import 'server-only';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { photoPlacements, photos } from '@/lib/db/schema';
import {
  gallerySpots,
  photoSpots,
  type GallerySpotKey,
  type PhotoSpotKey,
  type SingleSpotKey,
} from './spots';

export type Photo = {
  url: string;
  alt: string;
  width: number;
  height: number;
};

/** Shown in a single spot that has no visible photo. */
export const defaultPhoto: Photo = {
  url: '/images/default-photo.jpg',
  alt: 'Tall grass and wildflowers in front of rolling hills in warm evening light',
  width: 1024,
  height: 683,
};

/** One photo for each single spot, and a list for each gallery. */
export type PhotosBySpot<K extends PhotoSpotKey> = {
  [Key in K]: Key extends SingleSpotKey ? Photo : Photo[];
};

/** The first visible photo in the spot, or the default photo. */
export async function getSinglePhoto(spot: SingleSpotKey): Promise<Photo> {
  return (await getPhotosForSpots([spot]))[spot];
}

/** The visible photos in the gallery, in order. */
export async function getGallery(spot: GallerySpotKey): Promise<Photo[]> {
  return (await getPhotosForSpots([spot]))[spot];
}

/**
 * Loads the photos for many spots in one query. Never throws: when the database
 * fails, every spot is treated as empty.
 */
export async function getPhotosForSpots<K extends PhotoSpotKey>(
  spots: readonly K[]
): Promise<PhotosBySpot<K>> {
  const placed = await loadVisiblePhotos(spots);

  const result: Partial<Record<PhotoSpotKey, Photo | Photo[]>> = {};
  for (const { key, kind } of photoSpots) {
    if (!(spots as readonly PhotoSpotKey[]).includes(key)) continue;
    const found = placed
      .filter(({ spot }) => spot === key)
      .map(({ photo }) => photo);
    result[key] = kind === 'single' ? (found[0] ?? defaultPhoto) : found;
  }
  return result as PhotosBySpot<K>;
}

/** The galleries that have a visible photo. Empty when the database fails. */
export async function getGalleriesWithPhotos(): Promise<GallerySpotKey[]> {
  const galleries = gallerySpots.map(({ key }) => key);
  const placed = await getPhotosForSpots(galleries);
  return galleries.filter((key) => placed[key].length > 0);
}

async function loadVisiblePhotos(spots: readonly PhotoSpotKey[]) {
  try {
    return await db
      .select({
        spot: photoPlacements.spot,
        photo: {
          url: photos.url,
          alt: photos.alt,
          width: photos.width,
          height: photos.height,
        },
      })
      .from(photoPlacements)
      .innerJoin(photos, eq(photoPlacements.photoId, photos.id))
      .where(
        and(
          inArray(photoPlacements.spot, [...spots]),
          eq(photoPlacements.isVisible, true)
        )
      )
      // The id settles ties, so photos with the same order never swap places.
      .orderBy(asc(photoPlacements.displayOrder), asc(photoPlacements.id));
  } catch (error) {
    console.error('Error loading photos:', error);
    return [];
  }
}
