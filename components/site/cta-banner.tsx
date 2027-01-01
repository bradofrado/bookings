import { ButtonLink } from './button-link';
import { TintedPhoto } from './tinted-photo';
import type { SiteLink, SitePhoto } from './types';

export function CtaBanner({
  photo,
  text,
  button,
}: {
  photo: SitePhoto;
  text: string;
  button: SiteLink;
}) {
  return (
    <TintedPhoto photo={photo}>
      <p className="text-balance text-2xl leading-relaxed md:text-3xl">
        {text}
      </p>
      <ButtonLink {...button} className="mt-8" />
    </TintedPhoto>
  );
}
