import type { SiteLink } from '@/components/site/types';

interface MenuEntry {
  label: string;
  path: string;
  /** Turn this on in the same change that adds the page, never before. */
  live: boolean;
}

interface Site {
  name: string;
  /** Used beside the logo, where the full name does not fit. */
  shortName: string;
  email: string;
  phone: { label: string; href: string };
  /** Where every Book button leads. */
  bookHref: string;
  /** Only add addresses that the owner supplied. Nothing shows while it is empty. */
  socialLinks: SiteLink[];
  menu: MenuEntry[];
}

export const site: Site = {
  name: 'Meadow & Co Photography',
  shortName: 'Meadow & Co',
  email: 'hello@comeadow.com',
  phone: { label: '(801) 671-9331', href: 'tel:+18016719331' },
  bookHref: '/contact',
  socialLinks: [{ label: 'Instagram', href: 'https://www.instagram.com/co.meadow/' }],
  menu: [
    { label: 'Portfolio', path: '/portfolio', live: true },
    { label: 'Couples', path: '/couples', live: true },
    { label: 'Families', path: '/families', live: true },
    { label: 'Portraits', path: '/portraits', live: true },
    { label: 'Pricing', path: '/pricing', live: true },
    { label: 'About', path: '/about', live: true },
  ],
};

/** Sections of the one-page site, linked until the first page is live. */
const sectionLinks: SiteLink[] = [
  { label: 'Services', href: '/#services' },
  { label: 'Gallery', href: '/#gallery' },
];

/** The links that the header, the mobile menu and the footer show. */
export function getMenuLinks(): SiteLink[] {
  const live = site.menu.filter((entry) => entry.live);
  if (live.length === 0) return sectionLinks;
  return live.map(({ label, path }) => ({ label, href: path }));
}

/**
 * The links of `LinkRow`. Contact leads wherever the Book buttons do, and
 * Portfolio leads to the photos on the home page until its own page is live.
 */
export function getLinkRow(): [SiteLink, SiteLink, SiteLink] {
  const portfolioLive = site.menu.some(
    ({ path, live }) => path === '/portfolio' && live
  );
  return [
    { label: 'About', href: '/about' },
    { label: 'Portfolio', href: portfolioLive ? '/portfolio' : '/#gallery' },
    { label: 'Contact', href: site.bookHref },
  ];
}
