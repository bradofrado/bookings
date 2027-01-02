import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { coverScale, focusRing } from './styles';
import type { SiteLink, SitePhoto } from './types';

export function SplitRow({
  photo,
  title,
  text,
  price,
  link,
  children,
  flip = false,
  headingLevel: Heading = 'h2',
}: {
  photo: SitePhoto;
  title: string;
  text?: string;
  /** Already formatted, such as "From $150". */
  price?: string;
  link?: SiteLink;
  /** Anything else for the panel, such as a list of prices. */
  children?: React.ReactNode;
  /** Puts the photo on the right. Phones always show it first. */
  flip?: boolean;
  /** Use h3 when the row sits under a SectionHeading. */
  headingLevel?: 'h2' | 'h3';
}) {
  const phone = coverScale(photo, 4 / 3);
  const wide = coverScale(photo, 1);

  return (
    <div className="mx-auto max-w-6xl px-6">
      <div className={cn('flex flex-col', flip ? 'md:flex-row-reverse' : 'md:flex-row')}>
        <div className="relative aspect-[4/3] md:aspect-square md:w-1/2">
          <Image
            src={photo.url}
            alt={photo.alt}
            fill
            sizes={`(max-width: 767px) calc((100vw - 48px) * ${phone.toFixed(2)}), (max-width: 1152px) calc((50vw - 24px) * ${wide.toFixed(2)}), ${Math.round(552 * wide)}px`}
            className="object-cover"
          />
        </div>
        <div className="flex min-w-0 flex-col items-center justify-center bg-brand-sand px-6 py-12 text-center md:w-1/2 md:px-12">
          <Heading className="site-heading max-w-full text-2xl text-foreground md:text-3xl">
            {title}
          </Heading>
          {text ? (
            <p className="mt-5 max-w-full break-words leading-relaxed text-foreground">
              {text}
            </p>
          ) : null}
          {price ? (
            <p className="mt-5 text-lg text-muted-foreground">{price}</p>
          ) : null}
          {children}
          {link ? (
            <Link
              href={link.href}
              className={cn(
                'mt-8 border-b border-brand-charcoal pb-1 text-sm font-medium uppercase tracking-[0.2em] text-foreground transition-colors hover:text-muted-foreground',
                focusRing
              )}
            >
              {link.label}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
