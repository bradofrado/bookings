import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CtaBanner } from '@/components/site/cta-banner';
import { LinkRow } from '@/components/site/link-row';
import { LinkTiles } from '@/components/site/link-tiles';
import { PageBanner } from '@/components/site/page-banner';
import { portfolio } from '@/content/portfolio';
import { serviceContent } from '@/content/services';
import { getPhotosForSpots } from '@/lib/photos/queries';
import { getLinkRow, site } from '@/lib/site';

export const metadata: Metadata = {
  title: `${portfolio.title} | ${site.name}`,
  description:
    'Photos of couples and families, and portraits, by Kylie of Meadow & Co. Choose a kind of session to see more.',
};

export default async function PortfolioPage() {
  const photos = await getPhotosForSpots([
    'portfolio.banner',
    'portfolio.couples',
    'portfolio.families',
    'portfolio.portraits',
    'home.cta',
  ]);
  const tile = (page: 'couples' | 'families' | 'portraits') => ({
    href: `/${page}`,
    label: serviceContent[page].title,
    photo: photos[`portfolio.${page}`],
  });

  return (
    <>
      <SiteHeader />
      <main className="pt-16">
        <PageBanner
          photo={photos['portfolio.banner']}
          title={portfolio.title}
          text={portfolio.text}
        />
        <div className="py-16 md:py-24">
          <LinkTiles tiles={[tile('couples'), tile('families'), tile('portraits')]} />
        </div>
        <CtaBanner
          photo={photos['home.cta']}
          text={portfolio.closing}
          button={{ href: site.bookHref, label: 'Book a session' }}
        />
        <div className="py-16">
          <LinkRow links={getLinkRow()} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
