import { Camera } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="border-t border-brand-taupe/40 bg-brand-sand/30 py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-brand-teal" />
            <span className="font-serif text-lg text-foreground">
              Meadow & Co
            </span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Professional portrait photography capturing authentic moments for
            couples and families.
          </p>
          <div className="flex items-center gap-8">
            <a
              href="mailto:hello@ardenstudio.com"
              className="text-xs tracking-wide text-muted-foreground transition-colors hover:text-foreground"
            >
              hello@ardenstudio.com
            </a>
            <span className="text-border">|</span>
            <a
              href="tel:+15551234567"
              className="text-xs tracking-wide text-muted-foreground transition-colors hover:text-foreground"
            >
              (555) 123-4567
            </a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground/60">
            {'Meadow & Co. All rights reserved.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
