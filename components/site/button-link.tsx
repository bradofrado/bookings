import Link from 'next/link';
import { cn } from '@/lib/utils';
import { focusRing } from './styles';
import type { SiteLink } from './types';

export function ButtonLink({
  href,
  label,
  hiddenLabel,
  className,
}: SiteLink & {
  /** Read aloud after the label, to tell apart links that look the same. */
  hiddenLabel?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-block rounded-none border-2 border-brand-ivory bg-brand-teal px-8 py-3 text-center text-xs font-medium uppercase tracking-[0.2em] text-brand-ivory transition-colors hover:border-brand-teal hover:bg-brand-ivory hover:text-brand-charcoal',
        focusRing,
        className
      )}
    >
      {label}
      {hiddenLabel ? <span className="sr-only"> {hiddenLabel}</span> : null}
    </Link>
  );
}
