import Image from 'next/image';
import Link from 'next/link';
import MainPhoto from '@/assets/images/hero.jpg';
import LogoWhite from '@/assets/svgs/logo-white.svg';
import { site } from '@/lib/site';

export function HeroSection() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <Image
        src={MainPhoto}
        alt="Golden hour portrait photography session"
        fill
        className="object-cover"
        priority
      />
      <div className="absolute inset-0 bg-brand-charcoal/50" />
      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center">
        <LogoWhite className="size-24 mx-auto mb-4" />
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.3em] text-background/80">
          Lifestyle Photography
        </p>
        <h1 className="font-serif text-5xl leading-tight text-background md:text-7xl md:leading-tight text-balance">
          Moments Framed Forever
        </h1>
        <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-background/80">
          Professional portrait sessions for couples and families. Capturing
          authentic connections in natural light.
        </p>
        <Link
          href={site.bookHref}
          className="mt-10 inline-block rounded-none border-2 border-brand-ivory bg-brand-teal/90 px-8 py-3 text-xs font-medium uppercase tracking-[0.2em] text-brand-ivory transition-all hover:bg-brand-ivory hover:text-brand-charcoal hover:border-brand-teal"
        >
          Book Your Session
        </Link>
      </div>
    </section>
  );
}
