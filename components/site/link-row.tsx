import Link from 'next/link';
import { cn } from '@/lib/utils';
import { focusRing } from './styles';
import type { SiteLink } from './types';

/** Three links: About, Portfolio and Contact. */
export function LinkRow({ links }: { links: [SiteLink, SiteLink, SiteLink] }) {
  return (
    <nav aria-label="More pages" className="mx-auto max-w-4xl px-6">
      <ul role="list" className="grid grid-cols-3 border-y border-brand-taupe">
        {links.map((link) => (
          <li key={link.href} className="min-w-0">
            <Link
              href={link.href}
              className={cn(
                'block break-words py-6 text-center text-xs font-medium uppercase tracking-[0.1em] text-foreground transition-colors hover:text-muted-foreground sm:text-sm sm:tracking-[0.2em]',
                focusRing
              )}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
