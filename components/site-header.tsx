import Image from 'next/image';
import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-brand-ivory/95 backdrop-blur-md border-b border-brand-taupe/30">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <Image
            className="size-12"
            src="/logo-small.svg"
            alt="Meadow & Co"
            width={100}
            height={100}
          />
          <span className="font-serif text-xl tracking-tight text-foreground">
            Meadow & Co
          </span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          <Link
            href="#services"
            className="text-sm tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Services
          </Link>
          <Link
            href="#gallery"
            className="text-sm tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Gallery
          </Link>
          <Link
            href="#booking"
            className="text-sm tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Book Now
          </Link>
        </nav>
        <Link
          href="#booking"
          className="rounded-none border border-brand-teal bg-brand-teal px-5 py-2 text-xs font-medium uppercase tracking-widest text-brand-ivory transition-all hover:bg-brand-charcoal hover:border-brand-charcoal"
        >
          Book a Session
        </Link>
      </div>
    </header>
  );
}
