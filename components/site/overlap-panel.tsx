import Image from 'next/image';
import { cn } from '@/lib/utils';
import { ButtonLink } from './button-link';
import { coverScale } from './styles';
import type { SiteLink, SitePhoto } from './types';

/** The place of each photo, and its share of the width of the pair. */
const places = [
  { className: 'left-0 top-0 w-[62%]', share: 0.62 },
  { className: 'bottom-0 right-0 w-1/2 border-8 border-brand-ivory', share: 0.5 },
];

/** Words beside two photos that overlap. Phones show the photos first. */
export function OverlapPanel({
  photos,
  title,
  text,
  button,
}: {
  /** The second one lies on top. */
  photos: [SitePhoto, SitePhoto];
  title: string;
  text: string;
  button: SiteLink;
}) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2 md:gap-16">
      <div className="relative aspect-square md:order-last">
        {photos.map((photo, index) => {
          const { className, share } = places[index];
          const scale = share * coverScale(photo, 4 / 5);
          return (
            <div key={index} className={cn('absolute aspect-[4/5]', className)}>
              <div className="relative h-full">
                <Image
                  src={photo.url}
                  alt={photo.alt}
                  fill
                  sizes={`(max-width: 767px) calc((100vw - 48px) * ${scale.toFixed(2)}), (max-width: 1152px) calc((50vw - 56px) * ${scale.toFixed(2)}), ${Math.round(520 * scale)}px`}
                  className="object-cover"
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="min-w-0 text-center">
        <h2 className="site-heading text-2xl text-foreground md:text-3xl">{title}</h2>
        <p className="mt-6 text-balance break-words text-xl leading-relaxed text-foreground md:text-2xl md:leading-relaxed">
          {text}
        </p>
        <ButtonLink {...button} className="mt-8" />
      </div>
    </div>
  );
}
