import type { listPhotos } from '@/lib/actions/photo.actions';
import type { PhotoSpotKey } from './spots';

/** A photo as the admin sees it, with every place that uses it. */
export type AdminPhoto = Extract<
  Awaited<ReturnType<typeof listPhotos>>,
  { success: true }
>['data'][number];

export type PlacedPhoto = {
  placementId: number;
  isVisible: boolean;
  photo: AdminPhoto;
};

/** Every photo in the spot, hidden ones too, in the order of the public site. */
export function photosInSpot(photos: AdminPhoto[], spot: PhotoSpotKey): PlacedPhoto[] {
  return photos
    .flatMap((photo) =>
      photo.placements
        .filter((placement) => placement.spot === spot)
        .map(({ id, isVisible, displayOrder }) => ({
          placementId: id,
          isVisible,
          displayOrder,
          photo,
        }))
    )
    .sort((a, b) => a.displayOrder - b.displayOrder || a.placementId - b.placementId);
}

/** Calls a server action, and turns a lost connection into an error to show. */
export async function callAction<T>(action: () => Promise<T>) {
  try {
    return await action();
  } catch (error) {
    console.error('Server action failed:', error);
    return {
      success: false as const,
      error: 'The site could not be reached. Check your connection and try again.',
    };
  }
}
