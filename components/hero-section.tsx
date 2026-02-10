import Image from 'next/image';
import Link from 'next/link';
import MainPhoto from '@/assets/images/hero.jpg';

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
      <div className="absolute inset-0 bg-foreground/40" />
      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center">
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.3em] text-background/80">
          Portrait Photography
        </p>
        <h1 className="font-serif text-5xl leading-tight text-background md:text-7xl md:leading-tight text-balance">
          Moments Worth Remembering
        </h1>
        <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-background/80">
          Professional portrait sessions for couples and families. Capturing
          authentic connections in natural light.
        </p>
        <Link
          href="#booking"
          className="mt-10 inline-block rounded-none border border-background bg-transparent px-8 py-3 text-xs font-medium uppercase tracking-[0.2em] text-background transition-colors hover:bg-background hover:text-foreground"
        >
          Book Your Session
        </Link>
      </div>
    </section>
  );
}
