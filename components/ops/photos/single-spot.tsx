import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { photosInSpot, type AdminPhoto } from '@/lib/photos/admin';
import type { PhotoSpot } from '@/lib/photos/spots';
import { PhotoPicker } from './photo-picker';

interface SingleSpotProps {
  spot: Extract<PhotoSpot, { kind: 'single' }>;
  photos: AdminPhoto[];
}

export function SingleSpot({ spot, photos }: SingleSpotProps) {
  // The one that visitors see, as in getSinglePhoto.
  const current = photosInSpot(photos, spot.key).find(({ isVisible }) => isVisible)?.photo;

  return (
    <section
      aria-label={spot.label}
      className="flex flex-col gap-2 rounded-lg border bg-card p-3"
    >
      <h4 className="text-sm font-medium">{spot.label}</h4>
      <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
        {current ? (
          <Image
            src={current.url}
            alt={current.alt}
            fill
            sizes="(min-width: 1024px) 270px, 50vw"
            className="object-cover"
          />
        ) : (
          <p className="flex h-full flex-col items-center justify-center p-2 text-center text-xs text-muted-foreground">
            <span className="text-sm font-medium">Empty</span>
            Visitors see a default photo.
          </p>
        )}
      </div>
      <PhotoPicker spot={spot} photos={photos}>
        <Button variant="outline" size="sm" className="mt-auto">
          Change
          <span className="sr-only">{spot.label}</span>
        </Button>
      </PhotoPicker>
    </section>
  );
}
