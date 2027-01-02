import Image from 'next/image';
import { ButtonLink } from './button-link';
import type { SiteLink, SitePhoto } from './types';

/**
 * The large photo that opens the home page. Its tint is lighter than that of
 * `TintedPhoto`, which only large text like the title can be read on.
 */
export function Hero({
  photo,
  title,
  button,
}: {
  photo: SitePhoto;
  title: string;
  button: SiteLink;
}) {
  const ratio = photo.width / photo.height;

  return (
    <section className="relative flex min-h-[max(26rem,85vh)] items-center justify-center overflow-hidden bg-brand-charcoal">
      <Image
        src={photo.url}
        alt={photo.alt}
        fill
        preload
        fetchPriority="high"
        // On narrow screens the height decides how wide the photo is drawn.
        sizes={`max(100vw, ${Math.round(26 * ratio)}rem, ${Math.round(85 * ratio)}vh)`}
        className="object-cover"
      />
      <div className="absolute inset-0 bg-black/45" />
      <div className="relative w-full max-w-4xl px-6 py-20 text-center text-brand-ivory">
        <h1 className="site-heading text-balance text-4xl md:text-6xl">{title}</h1>
        <ButtonLink {...button} className="mt-10" />
      </div>
    </section>
  );
}
