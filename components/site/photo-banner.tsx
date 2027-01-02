import Image from 'next/image';
import type { SitePhoto } from './types';

/** A wide photo at the top of a page, with no words on it and so no tint. */
export function PhotoBanner({ photo }: { photo: SitePhoto }) {
  const ratio = photo.width / photo.height;

  return (
    <div className="relative h-[max(20rem,60vh)] overflow-hidden bg-brand-charcoal">
      <Image
        src={photo.url}
        alt={photo.alt}
        fill
        preload
        // On narrow screens the height decides how wide the photo is drawn.
        sizes={`max(100vw, ${Math.round(20 * ratio)}rem, ${Math.round(60 * ratio)}vh)`}
        className="object-cover"
      />
    </div>
  );
}
