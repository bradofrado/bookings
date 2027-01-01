import { TintedPhoto } from './tinted-photo';
import type { SitePhoto } from './types';

export function PageBanner({
  photo,
  title,
  text,
}: {
  photo: SitePhoto;
  title: string;
  text?: string;
}) {
  return (
    <TintedPhoto photo={photo} preload>
      <h1 className="site-heading text-balance text-3xl md:text-5xl">
        {title}
      </h1>
      {text ? (
        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed">{text}</p>
      ) : null}
    </TintedPhoto>
  );
}
