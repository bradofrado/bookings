import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { SitePhoto } from './types';

/**
 * Photos run down the first column, then down the second. CSS columns keep the
 * markup in the order of the list, which is the order that keyboards and
 * screen readers follow. One photo stands alone in the middle.
 *
 * Photos load when they are scrolled near. Their sizes are known before that,
 * so nothing moves as they arrive.
 */
export function PhotoGrid({
  photos,
  atTop = false,
}: {
  photos: SitePhoto[];
  /** Loads the first photo right away, for a grid that the page opens with. */
  atTop?: boolean;
}) {
  if (photos.length === 0) return null;

  return (
    <div className="mx-auto max-w-6xl px-6">
      {/* Safari drops the list role from unstyled lists without this role. */}
      <ul
        role="list"
        className={cn(
          '-mb-4 gap-4',
          photos.length === 1
            ? 'mx-auto min-[480px]:w-[calc((100%-1rem)/2)]'
            : 'min-[480px]:columns-2'
        )}
      >
        {photos.map((photo, index) => (
          <li key={`${photo.url}-${index}`} className="break-inside-avoid pb-4">
            <Image
              src={photo.url}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading={atTop && index === 0 ? 'eager' : 'lazy'}
              fetchPriority={atTop && index === 0 ? 'high' : undefined}
              sizes="(max-width: 479px) calc(100vw - 48px), (max-width: 1152px) calc(50vw - 32px), 544px"
              className="h-auto w-full"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
