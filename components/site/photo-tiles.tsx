import Image from 'next/image';
import { coverScale } from './styles';
import type { SitePhoto } from './types';

/**
 * Photos cropped to one shape, two across on phones and three on larger
 * screens. A row that is not full is centered, so one photo looks intended.
 */
export function PhotoTiles({ photos }: { photos: SitePhoto[] }) {
  if (photos.length === 0) return null;

  return (
    <div className="mx-auto max-w-6xl px-6">
      {/* Safari drops the list role from unstyled lists without this role. */}
      <ul role="list" className="flex flex-wrap justify-center gap-4">
        {photos.map((photo, index) => {
          const scale = coverScale(photo, 4 / 5);
          return (
            <li
              key={`${photo.url}-${index}`}
              className="relative aspect-[4/5] w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)]"
            >
              <Image
                src={photo.url}
                alt={photo.alt}
                fill
                sizes={`(max-width: 767px) calc((50vw - 32px) * ${scale.toFixed(2)}), (max-width: 1152px) calc((33vw - 27px) * ${scale.toFixed(2)}), ${Math.round(358 * scale)}px`}
                className="object-cover"
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
