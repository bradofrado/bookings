import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import { home } from '@/content/home';
import { testimonials } from '@/content/testimonials';
import { db } from '@/lib/db';
import { bookingServices, photoPlacements, photos } from '@/lib/db/schema';
import { defaultPhoto } from '@/lib/photos/queries';
import { photoSpots } from '@/lib/photos/spots';
import type { ServicePage } from '@/lib/services/pages';

// These have their own tests, and the header is async, which
// renderToStaticMarkup cannot wait for.
vi.mock('@/components/site-header', () => ({ SiteHeader: () => null }));
vi.mock('@/components/site-footer', () => ({ SiteFooter: () => null }));
vi.mock('@/components/old-links', () => ({ OldLinks: () => null }));
// The real one only accepts addresses in the Blob store of the site.
vi.mock('next/image', async () => {
  const { createElement } = await import('react');
  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement('img', { src, alt }),
  };
});

afterEach(() => {
  testimonials.length = 0;
  vi.restoreAllMocks();
});

const homeSpots = photoSpots
  .filter(({ page }) => page === 'Home')
  .map(({ key }) => key);

async function addService(page: ServicePage, price: number, isActive = true) {
  const value = `${page}-${price}`;
  await db
    .insert(bookingServices)
    .values({ value, label: value, price, duration: 40, page, isActive });
}

const render = async () => renderToStaticMarkup(await HomePage());

const alts = (html: string) =>
  [...html.matchAll(/<img[^>]* alt="([^"]*)"/g)].map((match) => match[1]);

const prices = (html: string) => html.match(/From \$\d+/g) ?? [];

describe('the home page', () => {
  it('shows the photo of every Home spot, in the order of the Photos tab', async () => {
    for (const spot of homeSpots) {
      const [photo] = await db
        .insert(photos)
        .values({
          url: `https://blob.example/${spot}.jpg`,
          pathname: `${spot}.jpg`,
          alt: spot,
          width: 1200,
          height: 800,
        })
        .returning();
      await db.insert(photoPlacements).values({ spot, photoId: photo.id });
    }
    expect(alts(await render())).toEqual(homeSpots);
  });

  it('works without photos, services or testimonials', async () => {
    const html = await render();
    expect(alts(html)).toEqual(homeSpots.map(() => defaultPhoto.alt));
    expect(prices(html)).toEqual([]);
    expect(html).not.toContain('<blockquote');
  });

  it('has the headline as its only h1', async () => {
    const html = await render();
    expect([...html.matchAll(/<h1[^>]*>([^<]*)</g)].map((match) => match[1])).toEqual([
      home.headline,
    ]);
  });

  it('shows the lowest price of each page, and none for a page without services', async () => {
    await addService('couples', 12300);
    await addService('couples', 45600);
    await addService('couples', 100, false);
    await addService('portraits', 78900);

    const html = await render();
    expect(prices(html)).toEqual(['From $123', 'From $789']);
    const families = html.slice(html.indexOf('>Families<'), html.indexOf('>Portraits<'));
    expect(families).not.toContain('$');
  });

  it('still shows without prices when the services cannot be loaded', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db, 'select').mockImplementation(() => {
      throw new Error('no database');
    });
    const html = await render();
    expect(html).toContain(home.headline);
    expect(prices(html)).toEqual([]);
    expect(log).toHaveBeenCalled();
  });

  it('shows at most three testimonials', async () => {
    for (const name of ['A', 'B', 'C', 'D']) {
      testimonials.push({ quote: `From ${name}`, name, pages: [] });
    }
    expect((await render()).match(/<blockquote/g)).toHaveLength(3);
  });

  it('leads to every page', async () => {
    const html = await render();
    const hrefs = [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((match) => match[1]);
    expect(hrefs).toEqual([
      '/contact',
      '/about',
      '/portfolio',
      '/couples',
      '/families',
      '/portraits',
      '/about',
      '/portfolio',
      '/contact',
      '/contact',
    ]);
  });
});
