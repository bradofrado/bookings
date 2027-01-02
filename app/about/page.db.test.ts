import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import AboutPage from '@/app/about/page';
import { about } from '@/content/about';
import { db } from '@/lib/db';
import { photoPlacements, photos } from '@/lib/db/schema';
import { defaultPhoto } from '@/lib/photos/queries';
import type { PhotoSpotKey } from '@/lib/photos/spots';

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

async function place(spot: PhotoSpotKey, alt: string, isVisible = true) {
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
  await db.insert(photoPlacements).values({ spot, photoId: photo.id, isVisible });
}

const render = async () => renderToStaticMarkup(await AboutPage());

const alts = (html: string) =>
  [...html.matchAll(/<img[^>]* alt="([^"]*)"/g)].map((match) => match[1]);

describe('/about', () => {
  it('shows every photo with its description from the database', async () => {
    await place('home.cta', 'closing');
    await place('about.personal', 'personal one');
    await place('about.personal', 'personal two');
    await place('about.personal', 'hidden', false);
    await place('about.portrait', 'portrait');
    await place('about.banner', 'banner');

    expect(alts(await render())).toEqual([
      'banner',
      'portrait',
      'personal one',
      'personal two',
      'closing',
    ]);
  });

  it('leaves out the personal photos when there are none', async () => {
    const html = await render();
    expect(alts(html)).toEqual(Array(3).fill(defaultPhoto.alt));
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html.match(/<p>/g)).toHaveLength(about.bio.length);
  });
});
