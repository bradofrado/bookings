import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { coverScale, focusRing } from './styles';
import type { SiteLink, SitePhoto } from './types';

type Tile = SiteLink & { photo: SitePhoto };

/**
 * The shape of each tile. On larger screens the first one is as high as the
 * other two together, which makes it about 3 by 4.
 */
const shapes = [
  { className: 'aspect-[4/5] md:row-span-2 md:aspect-auto', phone: 4 / 5, wide: 3 / 4, share: 0.6 },
  { className: 'aspect-[4/3]', phone: 4 / 3, wide: 4 / 3, share: 0.4 },
  { className: 'aspect-[4/5]', phone: 4 / 5, wide: 4 / 5, share: 0.4 },
];

/**
 * Three large photos that each lead to a page: one tall beside two stacked, or
 * all in one column on phones.
 */
export function LinkTiles({ tiles }: { tiles: [Tile, Tile, Tile] }) {
  return (
    <div className="mx-auto max-w-6xl px-6">
      {/* Safari drops the list role from unstyled lists without this role. */}
      <ul role="list" className="grid gap-4 md:grid-cols-[3fr_2fr]">
        {tiles.map(({ href, label, photo }, index) => {
          const { className, phone, wide, share } = shapes[index];
          const phoneScale = coverScale(photo, phone).toFixed(2);
          const wideScale = coverScale(photo, wide);
          return (
            <li key={href} className={className}>
              <Link
                href={href}
                className={cn(
                  'group relative isolate block h-full overflow-hidden bg-brand-charcoal',
                  focusRing
                )}
              >
                {/* Before the photo, so that screen readers say the name first.
                    The tint is even behind the name and fades out above it. */}
                <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/60 from-70% to-transparent px-6 pb-6 pt-16 text-brand-ivory">
                  <h2 className="site-heading text-2xl md:text-3xl">{label}</h2>
                </div>
                <Image
                  src={photo.url}
                  alt={photo.alt}
                  fill
                  sizes={`(max-width: 767px) calc((100vw - 48px) * ${phoneScale}), (max-width: 1152px) calc((100vw - 64px) * ${(share * wideScale).toFixed(2)}), ${Math.round(1088 * share * wideScale)}px`}
                  className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
