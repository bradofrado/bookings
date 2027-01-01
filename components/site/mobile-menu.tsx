'use client';

import { useEffect, useState } from 'react';
import { LogOut, Menu } from 'lucide-react';
import { signout } from '@/lib/actions/auth.actions';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { NavLink } from './nav-link';
import { focusRing } from './styles';
import type { SiteLink } from './types';

/** The menu button below 1024 px (`lg`), and the sheet that it opens. */
export function MobileMenu({
  links,
  signedIn,
}: {
  links: SiteLink[];
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // The menu button is gone on wide screens, for example after turning a tablet.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const closeWhenWide = () => {
      if (wide.matches) setOpen(false);
    };
    wide.addEventListener('change', closeWhenWide);
    return () => wide.removeEventListener('change', closeWhenWide);
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className={cn(
          'flex size-11 items-center justify-center text-foreground lg:hidden',
          focusRing,
          'focus-visible:ring-offset-0'
        )}
      >
        <Menu aria-hidden className="size-6" />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>
      <SheetContent
        aria-describedby={undefined}
        className="overflow-y-auto outline-none"
        // The default is the first button, which is Sign Out. Start at the top.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <SheetTitle className="font-normal">Menu</SheetTitle>
        <nav aria-label="Main" className="mt-6">
          <ul role="list" className="border-t border-brand-taupe/40">
            {links.map((link) => (
              <li key={link.href} className="border-b border-brand-taupe/40">
                <NavLink
                  {...link}
                  onClick={close}
                  className="block py-4 text-base focus-visible:ring-offset-0"
                />
              </li>
            ))}
          </ul>
        </nav>
        {signedIn ? (
          <form action={signout} onSubmit={close}>
            <button
              type="submit"
              className={cn(
                'mt-4 flex w-full items-center gap-2 py-4 text-base tracking-wide text-muted-foreground transition-colors hover:text-foreground',
                focusRing,
                'focus-visible:ring-offset-0'
              )}
            >
              <LogOut aria-hidden className="size-4" />
              Sign Out
            </button>
          </form>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
