import Link from 'next/link';
import { LogOut, User } from 'lucide-react';
import { getCurrentUser, signout } from '@/lib/actions/auth.actions';
import { isAdmin } from '@/lib/auth/admin';
import { getMenuLinks, site } from '@/lib/site';
import { cn } from '@/lib/utils';
import { ButtonLink } from '@/components/site/button-link';
import { Logo } from '@/components/site/logo';
import { MobileMenu } from '@/components/site/mobile-menu';
import { NavLink } from '@/components/site/nav-link';
import { focusRing } from '@/components/site/styles';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** Fixed to the top and 4rem high, so pages leave room for it themselves. */
export async function SiteHeader() {
  const user = await getCurrentUser();
  const links = [
    ...getMenuLinks(),
    ...(isAdmin(user) ? [{ label: 'Ops', href: '/ops' }] : []),
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-brand-ivory/95 backdrop-blur-md border-b border-brand-taupe/30">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className={cn('flex items-center gap-2', focusRing)}>
          <Logo className="size-10 sm:size-12" />
          <span className="whitespace-nowrap font-serif text-lg tracking-tight text-foreground sm:text-xl">
            {site.shortName}
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
          <nav aria-label="Main" className="hidden lg:block">
            <ul role="list" className="flex items-center gap-6">
              {links.map((link) => (
                <li key={link.href}>
                  <NavLink {...link} />
                </li>
              ))}
            </ul>
          </nav>
          <ButtonLink
            href={site.bookHref}
            label="Book"
            className="border-brand-teal px-4 py-2 sm:px-5 focus-visible:ring-offset-2"
          />
          {user ? (
            <div className="hidden lg:block">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="rounded-none border-brand-taupe/40 bg-white hover:bg-brand-ivory hover:text-foreground"
                  >
                    <User aria-hidden className="h-4 w-4" />
                    <span className="sr-only">Account</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <form action={signout}>
                    <DropdownMenuItem asChild>
                      <button type="submit" className="w-full cursor-pointer">
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign Out
                      </button>
                    </DropdownMenuItem>
                  </form>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : null}
          <MobileMenu links={links} signedIn={user !== null} />
        </div>
      </div>
    </header>
  );
}
