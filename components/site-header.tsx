import { Camera } from 'lucide-react';
import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <Camera className="h-5 w-5 text-accent" />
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
          className="rounded-none border border-foreground bg-primary px-5 py-2 text-xs font-medium uppercase tracking-widest text-primary-foreground transition-colors hover:bg-foreground hover:text-background"
        >
          Book a Session
        </Link>
      </div>
    </header>
  );
}
