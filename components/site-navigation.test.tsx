import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { site } from '@/lib/site';
import { adminUser, makeUser, notAdmins, signInAs } from '@/tests/mocks/supabase';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn() }));

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));
vi.mock('next/navigation', () => ({ usePathname, redirect: vi.fn() }));
// The real menus render nothing until they are opened in a browser.
vi.mock('@/components/ui/sheet', () => {
  const Show = ({ children }: { children: ReactNode }) => <>{children}</>;
  return {
    Sheet: Show,
    SheetTrigger: Show,
    SheetTitle: Show,
    SheetContent: ({ children }: { children: ReactNode }) => (
      <div data-sheet>{children}</div>
    ),
  };
});

const startingMenu = structuredClone(site.menu);
const startingSocialLinks = site.socialLinks;

beforeEach(() => {
  signInAs(null);
  usePathname.mockReturnValue('/');
});

afterEach(() => {
  site.menu = structuredClone(startingMenu);
  site.socialLinks = startingSocialLinks;
});

const hrefs = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((match) => match[1]);

async function renderHeader() {
  const html = renderToStaticMarkup(await SiteHeader());
  const [bar, sheet] = html.split('data-sheet');
  return { html, bar, sheet };
}

function setLive(...paths: string[]) {
  for (const entry of site.menu) entry.live = paths.includes(entry.path);
}

const contactHrefs = [
  `mailto:${site.email}`,
  site.phone.href,
  'https://www.instagram.com/co.meadow/',
];

describe('with no live pages', () => {
  it('links to the sections of the home page', async () => {
    setLive();
    const { bar, sheet } = await renderHeader();
    expect(hrefs(bar)).toEqual(['/', '/#services', '/#gallery', site.bookHref]);
    expect(hrefs(sheet)).toEqual(['/#services', '/#gallery']);
    expect(hrefs(renderToStaticMarkup(<SiteFooter />))).toEqual([
      '/#services',
      '/#gallery',
      '/login',
      '/privacy',
      ...contactHrefs,
    ]);
  });
});

describe('with live pages', () => {
  it('shows only those, in menu order, in all three places', async () => {
    setLive('/about', '/couples');
    const { bar, sheet } = await renderHeader();
    expect(hrefs(bar)).toEqual(['/', '/couples', '/about', site.bookHref]);
    expect(hrefs(sheet)).toEqual(['/couples', '/about']);
    expect(hrefs(renderToStaticMarkup(<SiteFooter />))).toEqual([
      '/couples',
      '/about',
      '/login',
      '/privacy',
      ...contactHrefs,
    ]);
  });

  it('marks only the current page', async () => {
    setLive('/about', '/couples');
    usePathname.mockReturnValue('/about');
    const { bar, sheet } = await renderHeader();
    for (const html of [bar, sheet, renderToStaticMarkup(<SiteFooter />)]) {
      const current = html.match(/<a[^>]*aria-current="page"[^>]*>/g);
      expect(current).toHaveLength(1);
      expect(hrefs(current![0])).toEqual(['/about']);
    }
  });
});

describe('account links', () => {
  it('shows nothing about accounts when signed out', async () => {
    const { html } = await renderHeader();
    expect(html).not.toMatch(/Log In|Sign Up|Sign Out|Account/i);
  });

  it('shows the account menu, and Sign Out in the mobile menu', async () => {
    signInAs(makeUser());
    const { bar, sheet } = await renderHeader();
    expect(bar).toContain('Account');
    expect(sheet).toContain('Sign Out');
  });

  it('shows Ops to admins in both menus', async () => {
    signInAs(adminUser);
    const { bar, sheet } = await renderHeader();
    expect(hrefs(bar)).toContain('/ops');
    expect(hrefs(sheet)).toContain('/ops');
  });

  it.each(notAdmins)('hides Ops from %s', async (_, user) => {
    signInAs(user);
    expect(hrefs((await renderHeader()).html)).not.toContain('/ops');
  });
});

describe('footer', () => {
  it('shows social links once there are some', () => {
    site.socialLinks = [{ label: 'Example', href: 'https://social.example' }];
    expect(hrefs(renderToStaticMarkup(<SiteFooter />))).toContain(
      'https://social.example'
    );
  });

  it('shows the current year', () => {
    expect(renderToStaticMarkup(<SiteFooter />)).toContain(
      `© ${new Date().getFullYear()} Meadow &amp; Co Photography`
    );
  });
});
