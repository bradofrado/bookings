import { renderToStaticMarkup } from 'react-dom/server';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import PortfolioPage from '@/app/portfolio/page';
import { db } from '@/lib/db';
import { photoPlacements, photos } from '@/lib/db/schema';
import { defaultPhoto } from '@/lib/photos/queries';
import type { PhotoSpotKey } from '@/lib/photos/spots';
import { site } from '@/lib/site';

// These have their own tests, and the header is async, which
// renderToStaticMarkup cannot wait for.
vi.mock('@/components/site-header', () => ({ SiteHeader: () => null }));
vi.mock('@/components/site-footer', () => ({ SiteFooter: () => null }));
// The real one only accepts addresses in the Blob store of the site.
vi.mock('next/image', async () => {
  const { createElement } = await import('react');
  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement('img', { src, alt }),
  };
});

async function addPhoto(alt: string) {
  const [photo] = await db
    .insert(photos)
    .values({
      url: `https://blob.example/${alt}.jpg`,
      pathname: `${alt}.jpg`,
      alt,
      width: 1200,
      height: 800,
    })
    .returning();
  return photo.id;
}

async function place(spot: PhotoSpotKey, alt: string) {
  await db.insert(photoPlacements).values({ spot, photoId: await addPhoto(alt) });
}

const render = async () => renderToStaticMarkup(await PortfolioPage());

const alts = (html: string) =>
  [...html.matchAll(/<img[^>]* alt="([^"]*)"/g)].map((match) => match[1]);

/** The address, name and photo of each link that holds a photo. */
const tiles = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)]
    .filter(([, , content]) => content.includes('<img'))
    .map(([, href, content]) => [
      href,
      content.match(/<h2[^>]*>([^<]*)</)?.[1],
      alts(content)[0],
    ]);

describe('/portfolio', () => {
  it('leads to each page with its own photo', async () => {
    await place('home.cta', 'closing');
    await place('portfolio.portraits', 'portrait');
    await place('portfolio.families', 'family');
    await place('portfolio.couples', 'couple');
    await place('portfolio.banner', 'banner');

    const html = await render();
    expect(tiles(html)).toEqual([
      ['/couples', 'Couples', 'couple'],
      ['/families', 'Families', 'family'],
      ['/portraits', 'Portraits', 'portrait'],
    ]);
    expect(alts(html)).toEqual(['banner', 'couple', 'family', 'portrait', 'closing']);
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it('shows a changed photo on the next visit', async () => {
    await place('portfolio.couples', 'old');
    expect(tiles(await render())[0][2]).toBe('old');

    await db
      .update(photoPlacements)
      .set({ photoId: await addPhoto('new') })
      .where(eq(photoPlacements.spot, 'portfolio.couples'));
    expect(tiles(await render())[0][2]).toBe('new');
  });

  it('works without any photos', async () => {
    expect(alts(await render())).toEqual(Array(5).fill(defaultPhoto.alt));
  });

  it('is in the menu', () => {
    expect(site.menu).toContainEqual({ label: 'Portfolio', path: '/portfolio', live: true });
  });
});
