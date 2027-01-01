import Link from 'next/link';
import { LogOut, User } from 'lucide-react';
import LogoSmall from '@/assets/svgs/logo-small.svg';
import { getCurrentUser, signout } from '@/lib/actions/auth.actions';
import { isAdmin } from '@/lib/auth/admin';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export async function SiteHeader() {
  const user = await getCurrentUser();

  async function handleSignOut() {
    'use server';
    await signout();
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-brand-ivory/95 backdrop-blur-md border-b border-brand-taupe/30">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <LogoSmall className="size-12" />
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
          {isAdmin(user) ? (
            <Link
              href="/ops"
              className="text-sm tracking-wide text-muted-foreground transition-colors hover:text-foreground"
            >
              Ops
            </Link>
          ) : null}
        </nav>
        <Link
          href="#booking"
          className="md:hidden rounded-none border border-brand-teal bg-brand-teal px-5 py-2 text-xs font-medium uppercase tracking-widest text-brand-ivory transition-all hover:bg-brand-charcoal hover:border-brand-charcoal"
        >
          Book a Session
        </Link>
        {/* Auth Section */}
        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="rounded-none border-brand-taupe/40 bg-white hover:bg-brand-ivory"
                >
                  <User className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <form action={handleSignOut}>
                  <DropdownMenuItem asChild>
                    <button type="submit" className="w-full cursor-pointer">
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign Out
                    </button>
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm tracking-wide text-muted-foreground transition-colors hover:text-foreground"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="rounded-none border border-brand-teal bg-brand-teal px-5 py-2 text-xs font-medium uppercase tracking-widest text-brand-ivory transition-all hover:bg-brand-charcoal hover:border-brand-charcoal"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
