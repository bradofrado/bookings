import Image from 'next/image';
import { ButtonLink } from './button-link';
import { coverScale } from './styles';
import type { SiteLink, SitePhoto } from './types';

export function IntroPanel({
  photo,
  title,
  text,
  button,
  headingLevel: Heading = 'h2',
}: {
  photo: SitePhoto;
  title: string;
  /** A list shows each entry as its own paragraph. */
  text: string | string[];
  button: SiteLink;
  /** Use h1 when the panel holds the title of the page. */
  headingLevel?: 'h1' | 'h2';
}) {
  const scale = coverScale(photo, 4 / 5);

  return (
    <div className="mx-auto max-w-6xl px-6 md:grid md:grid-cols-12 md:items-center">
      <div className="relative z-10 mx-auto aspect-[4/5] w-3/4 md:col-span-5 md:col-start-1 md:row-start-1 md:w-full">
        <Image
          src={photo.url}
          alt={photo.alt}
          fill
          sizes={`(max-width: 767px) calc((75vw - 36px) * ${scale.toFixed(2)}), (max-width: 1152px) calc((42vw - 20px) * ${scale.toFixed(2)}), ${Math.round(460 * scale)}px`}
          className="object-cover"
        />
      </div>
      {/* The panel starts two columns before the portrait ends. */}
      <div className="-mt-16 bg-brand-sand px-6 pb-12 pt-28 text-center md:col-span-9 md:col-start-4 md:row-start-1 md:mt-0 md:py-20 md:pl-[28%] md:pr-12">
        <Heading className="site-heading text-2xl text-foreground md:text-3xl">
          {title}
        </Heading>
        <div className="mt-5 space-y-4 break-words leading-relaxed text-foreground">
          {[text].flat().map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <ButtonLink {...button} className="mt-8" />
      </div>
    </div>
  );
}
