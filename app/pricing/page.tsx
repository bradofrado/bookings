import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CommonQuestions } from '@/components/site/common-questions';
import { CtaBanner } from '@/components/site/cta-banner';
import { LinkRow } from '@/components/site/link-row';
import { PageBanner } from '@/components/site/page-banner';
import { ServicePrices } from '@/components/site/service-prices';
import { SplitRow } from '@/components/site/split-row';
import { faq } from '@/content/faq';
import { getPhotosForSpots } from '@/lib/photos/queries';
import { servicePages } from '@/lib/services/pages';
import { getPublicServicesByPage } from '@/lib/services/queries';
import { getLinkRow, site } from '@/lib/site';

export const metadata: Metadata = {
  title: `Pricing | ${site.name}`,
  description:
    'Prices and session lengths for couples, families and portraits with Kylie, and answers to common questions.',
};

// Otherwise the build loads the services to try the page, and fails when the
// database is not ready.
export const dynamic = 'force-dynamic';

export default async function PricingPage() {
  const [photos, services] = await Promise.all([
    getPhotosForSpots([
      'pricing.banner',
      'pricing.couples',
      'pricing.families',
      'pricing.portraits',
      'pricing.cta',
    ]),
    getPublicServicesByPage(),
  ]);
  const groups = servicePages.filter(({ key }) => services[key].length > 0);

  return (
    <>
      <SiteHeader />
      <main className="pt-16">
        <PageBanner
          photo={photos['pricing.banner']}
          title="Pricing"
          text="What each session costs, and how long it lasts."
        />
        <div className="space-y-16 py-16 md:space-y-24 md:py-24">
          {groups.map(({ key, label }, index) => (
            <SplitRow
              key={key}
              photo={photos[`pricing.${key}`]}
              title={label}
              flip={index % 2 === 1}
            >
              <ServicePrices services={services[key]} />
            </SplitRow>
          ))}
          <p className="mx-auto max-w-2xl px-6 text-center text-lg leading-relaxed">
            Some locations, such as rented studios, cost extra. The price is shown
            beside the location on the contact form.
          </p>
          <CommonQuestions questions={faq} />
        </div>
        <CtaBanner
          photo={photos['pricing.cta']}
          text="Found the session for you? Let's plan it together."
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
