import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { SitePhoto } from './types';

/** A wide photo, dark enough for ivory text even where the photo is white. */
export function TintedPhoto({
  photo,
  preload,
  className,
  children,
}: {
  photo: SitePhoto;
  preload?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const ratio = photo.width / photo.height;

  return (
    <section
      className={cn(
        'relative flex min-h-[max(22rem,60vh)] items-center justify-center overflow-hidden bg-brand-charcoal',
        className
      )}
    >
      <Image
        src={photo.url}
        alt={photo.alt}
        fill
        preload={preload}
        // On narrow screens the height decides how wide the photo is drawn.
        sizes={`max(100vw, ${Math.round(22 * ratio)}rem, ${Math.round(60 * ratio)}vh)`}
        className="object-cover"
      />
      <div className="absolute inset-0 bg-black/60" />
      <div className="relative w-full max-w-4xl break-words px-6 py-20 text-center text-brand-ivory">
        {children}
      </div>
    </section>
  );
}
