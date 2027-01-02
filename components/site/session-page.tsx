import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { photoCount } from '@/content/services';
import { testimonials } from '@/content/testimonials';
import { describeError } from '@/lib/describe-error';
import { getPhotosForSpots } from '@/lib/photos/queries';
import type { GallerySpotKey } from '@/lib/photos/spots';
import type { ServicePage } from '@/lib/services/pages';
import { getPublicServicesByPage } from '@/lib/services/queries';
import { getLinkRow, site } from '@/lib/site';
import { ButtonLink } from './button-link';
import { LinkRow } from './link-row';
import { PhotoGrid } from './photo-grid';
import { SectionHeading } from './section-heading';
import { SessionList } from './session-list';
import { TestimonialCards } from './testimonial-cards';

interface Gallery {
  spot: GallerySpotKey;
  /** Leave out when the page has one gallery. */
  heading?: string;
}

/** The page of one kind of session, such as /couples. */
export async function SessionPage({
  title,
  intro,
  galleries,
  page,
}: {
  title: string;
  intro: string;
  /** In the order of the page. One without visible photos is left out. */
  galleries: Gallery[];
  /** Whose services and testimonial the page shows. */
  page: ServicePage;
}) {
  const [photos, services] = await Promise.all([
    getPhotosForSpots(galleries.map(({ spot }) => spot)),
    getServices(page),
  ]);
  const shownGalleries = galleries.filter(({ spot }) => photos[spot].length > 0);
  const testimonial = testimonials.find(({ pages }) => pages.includes(page));

  return (
    <>
      <SiteHeader />
      <main className="space-y-16 pb-16 pt-32 md:space-y-24 md:pb-24 md:pt-40">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <h1 className="site-heading text-balance text-3xl text-foreground md:text-5xl">
            {title}
          </h1>
          <p className="mt-6 text-balance text-lg leading-relaxed text-foreground">{intro}</p>
        </div>
        {shownGalleries.map(({ spot, heading }, index) => (
          <section key={spot} className="space-y-8 md:space-y-12">
            {heading ? <SectionHeading title={heading} /> : null}
            <PhotoGrid photos={photos[spot]} atTop={index === 0} />
          </section>
        ))}
        <section className="space-y-8 md:space-y-12">
          <div>
            <SectionHeading title="Sessions" />
            {services.length > 0 ? (
              <p className="mt-4 px-6 text-center text-lg leading-relaxed text-foreground">
                {photoCount}
              </p>
            ) : null}
          </div>
          {services.length > 0 ? (
            <SessionList services={services} />
          ) : (
            <div className="mx-auto max-w-2xl px-6 text-center">
              <p className="leading-relaxed text-foreground">
                Tell me what you have in mind, and I&apos;ll help you plan your
                session.
              </p>
              <ButtonLink
                href={site.bookHref}
                label="Send me a message"
                className="mt-8"
              />
            </div>
          )}
        </section>
        {testimonial ? <TestimonialCards testimonials={[testimonial]} /> : null}
        <LinkRow links={getLinkRow()} />
      </main>
      <SiteFooter />
    </>
  );
}

/** Empty when the database fails, so that the rest of the page still shows. */
async function getServices(page: ServicePage) {
  try {
    return (await getPublicServicesByPage())[page];
  } catch (error) {
    console.error(`Failed to load the services of /${page}:`, describeError(error));
    return [];
  }
}
