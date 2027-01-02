import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CtaBanner } from '@/components/site/cta-banner';
import { IntroPanel } from '@/components/site/intro-panel';
import { LinkRow } from '@/components/site/link-row';
import { PhotoBanner } from '@/components/site/photo-banner';
import { PhotoTiles } from '@/components/site/photo-tiles';
import { about } from '@/content/about';
import { getPhotosForSpots } from '@/lib/photos/queries';
import { getLinkRow, site } from '@/lib/site';

export const metadata: Metadata = {
  title: `About Kylie | ${site.name}`,
  description:
    'Meet Kylie, the photographer at Meadow & Co, who photographs couples and families in natural light.',
};

export default async function AboutPage() {
  const photos = await getPhotosForSpots([
    'about.banner',
    'about.portrait',
    'about.personal',
    'home.cta',
  ]);
  const book = { href: site.bookHref, label: 'Book a session' };

  return (
    <>
      <SiteHeader />
      <main className="pt-16">
        <PhotoBanner photo={photos['about.banner']} />
        <div className="relative -mt-24 space-y-16 pb-16 md:-mt-40 md:space-y-24 md:pb-24">
          <IntroPanel
            photo={photos['about.portrait']}
            title={about.title}
            headingLevel="h1"
            text={about.bio}
            button={book}
          />
          <PhotoTiles photos={photos['about.personal']} />
        </div>
        <CtaBanner photo={photos['home.cta']} text={about.closing} button={book} />
        <div className="py-16">
          <LinkRow links={getLinkRow()} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
