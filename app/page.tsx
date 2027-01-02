import { OldLinks } from '@/components/old-links';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CtaBanner } from '@/components/site/cta-banner';
import { Hero } from '@/components/site/hero';
import { IntroPanel } from '@/components/site/intro-panel';
import { LinkRow } from '@/components/site/link-row';
import { OverlapPanel } from '@/components/site/overlap-panel';
import { SectionHeading } from '@/components/site/section-heading';
import { SplitRow } from '@/components/site/split-row';
import { TestimonialCards } from '@/components/site/testimonial-cards';
import { about } from '@/content/about';
import { home } from '@/content/home';
import { testimonials } from '@/content/testimonials';
import { describeError } from '@/lib/describe-error';
import { getPhotosForSpots } from '@/lib/photos/queries';
import { servicePages, type ServicePage } from '@/lib/services/pages';
import { getFromPrice } from '@/lib/services/queries';
import { getLinkRow, site } from '@/lib/site';
import { formatPrice } from '@/lib/utils';

export default async function HomePage() {
  const [photos, ...prices] = await Promise.all([
    getPhotosForSpots([
      'home.hero',
      'home.intro',
      'home.style-1',
      'home.style-2',
      'home.couples',
      'home.families',
      'home.portraits',
      'home.cta',
    ]),
    ...servicePages.map(({ key }) => getPriceText(key)),
  ]);
  const book = { href: site.bookHref, label: 'Book a session' };

  return (
    <>
      <OldLinks />
      <SiteHeader />
      <main className="pt-16">
        <Hero photo={photos['home.hero']} title={home.headline} button={book} />
        <div className="space-y-16 py-16 md:space-y-24 md:py-24">
          <IntroPanel
            photo={photos['home.intro']}
            title={about.title}
            text={home.intro}
            button={{ href: '/about', label: 'More about me' }}
          />
          <OverlapPanel
            photos={[photos['home.style-1'], photos['home.style-2']]}
            {...home.style}
            button={{ href: '/portfolio', label: 'See my portfolio' }}
          />
          <TestimonialCards testimonials={testimonials} />
          <section className="space-y-8 md:space-y-12">
            <SectionHeading title="Sessions" />
            <div className="space-y-8 md:space-y-0">
              {servicePages.map(({ key, label }, index) => (
                <SplitRow
                  key={key}
                  photo={photos[`home.${key}`]}
                  title={label}
                  headingLevel="h3"
                  text={home.sessions[key].text}
                  price={prices[index]}
                  link={{ href: `/${key}`, label: home.sessions[key].link }}
                  flip={index % 2 === 1}
                />
              ))}
            </div>
          </section>
          <LinkRow links={getLinkRow()} />
        </div>
        <CtaBanner photo={photos['home.cta']} text={home.closing} button={book} />
      </main>
      <SiteFooter />
    </>
  );
}

/**
 * Such as "From $000". Undefined when the page has no services, or when the
 * database fails, so that the rest of the home page still shows.
 */
async function getPriceText(page: ServicePage) {
  try {
    const price = await getFromPrice(page);
    return price === null ? undefined : `From ${formatPrice(price)}`;
  } catch (error) {
    console.error(`Failed to load the price of /${page}:`, describeError(error));
  }
}
