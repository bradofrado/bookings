'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { focusRing } from './styles';
import type { SiteLink } from './types';

/** A menu link that is underlined while its page is open. */
export function NavLink({
  href,
  label,
  className,
  onClick,
}: SiteLink & { className?: string; onClick?: () => void }) {
  const isCurrent = usePathname() === href;

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isCurrent ? 'page' : undefined}
      className={cn(
        'text-sm tracking-wide text-muted-foreground decoration-brand-teal decoration-2 underline-offset-8 transition-colors hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline',
        focusRing,
        className
      )}
    >
      {label}
    </Link>
  );
}
