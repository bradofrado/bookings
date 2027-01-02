import Link from 'next/link';
import { cn } from '@/lib/utils';
import { focusRing } from './styles';
import type { SiteLink } from './types';

export function ButtonLink({
  href,
  label,
  ariaLabel,
  className,
}: SiteLink & {
  /** Says more than the label where buttons share one. Start it with the label. */
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn(
        'inline-block rounded-none border-2 border-brand-ivory bg-brand-teal px-8 py-3 text-center text-xs font-medium uppercase tracking-[0.2em] text-brand-ivory transition-colors hover:border-brand-teal hover:bg-brand-ivory hover:text-brand-charcoal',
        focusRing,
        className
      )}
    >
      {label}
    </Link>
  );
}
