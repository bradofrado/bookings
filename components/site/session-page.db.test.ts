import { createElement, type ReactElement } from 'react';
import { renderToReadableStream } from 'react-dom/server.edge';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CouplesPage from '@/app/couples/page';
import FamiliesPage from '@/app/families/page';
import PortraitsPage from '@/app/portraits/page';
import { testimonials } from '@/content/testimonials';
import { db } from '@/lib/db';
import { bookingServices, photoPlacements, photos } from '@/lib/db/schema';
import type { PhotoSpotKey } from '@/lib/photos/spots';
import type { InsertBookingService } from '@/lib/types/booking.types';

// These have their own tests.
vi.mock('@/components/site-header', () => ({ SiteHeader: () => null }));
vi.mock('@/components/site-footer', () => ({ SiteFooter: () => null }));
// The real one only accepts addresses in the Blob store of the site.
vi.mock('next/image', async () => {
  const { createElement: create } = await import('react');
  return {
    default: ({ src, alt, loading, width, height }: Record<string, string>) =>
      create('img', { src, alt, loading, width, height }),
  };
});

afterEach(() => {
  testimonials.length = 0;
  vi.restoreAllMocks();
});

async function addService(value: string, options: Partial<InsertBookingService> = {}) {
  await db
    .insert(bookingServices)
    .values({ value, label: value, price: 15000, duration: 40, ...options });
}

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

/** Waits for async components, which renderToStaticMarkup cannot do. */
async function render(Page: () => ReactElement) {
  const stream = await renderToReadableStream(createElement(Page));
  await stream.allReady;
  return new Response(stream).text();
}

const all = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map((match) => match[1]);
const headings = (html: string) => all(html, /<h2[^>]*>([^<]*)</g);
const sessions = (html: string) => all(html, /<h3[^>]*>([^<]*)</g);
const alts = (html: string) => all(html, /<img[^>]* alt="([^"]*)"/g);
const bookLinks = (html: string) => all(html, /href="(\/contact\?[^"]*)"/g);

describe('each page', () => {
  it.each([
    ['couples', CouplesPage, 'couples.gallery'],
    ['families', FamiliesPage, 'families.gallery'],
    ['portraits', PortraitsPage, 'portraits.individuals'],
  ] as const)('/%s shows only its own photos and services', async (page, Page, spot) => {
    for (const key of ['couples', 'families', 'portraits'] as const) {
      await addService(`${key}-session`, { page: key });
    }
    await place('couples.gallery', 'couples photo');
    await place('families.gallery', 'families photo');
    await place('portraits.individuals', 'portraits photo');
    await place(spot, 'hidden photo', false);

    const html = await render(Page);

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(alts(html)).toEqual([`${page} photo`]);
    expect(sessions(html)).toEqual([`${page}-session`]);
    expect(bookLinks(html)).toEqual([`/contact?service=${page}-session`]);
    expect(html.match(/85\+ photos/g)).toHaveLength(1);
  });
});

describe('sessions', () => {
  it('follow the database on the next visit', async () => {
    await addService('couple', {
      page: 'couples', label: 'Couple', description: 'For two', price: 12500, duration: 45,
    });
    const before = await render(CouplesPage);
    expect(before).toContain('$125 · 45 min');
    expect(before).toContain('For two');
    expect(before).toContain('aria-label="Book: Couple"');

    await db.update(bookingServices).set({ price: 20000, duration: 60, description: null });
    const after = await render(CouplesPage);
    expect(after).toContain('$200 · 60 min');
    expect(after).not.toMatch(/\$125|45 min|For two/);
  });

  it('can have any value in the address of the contact form', async () => {
    await addService('big & small', { page: 'families' });
    expect(bookLinks(await render(FamiliesPage))).toEqual([
      '/contact?service=big%20%26%20small',
    ]);
  });
});

describe('/portraits', () => {
  it('shows the Brand group and Brand Shoot only with a visible brand photo', async () => {
    await addService('individual', { page: 'portraits' });
    await addService('brand-shoot', { page: 'portraits', requiresGallery: 'portraits.brand' });
    await place('portraits.individuals', 'individual');
    await place('portraits.graduates', 'graduate');

    const without = async () => {
      const html = await render(PortraitsPage);
      expect(headings(html)).toEqual(['Individuals', 'Graduates', 'Sessions']);
      expect(sessions(html)).toEqual(['individual']);
    };
    await without();

    await place('portraits.brand', 'brand');
    const html = await render(PortraitsPage);
    expect(headings(html)).toEqual(['Individuals', 'Graduates', 'Brand', 'Sessions']);
    expect(alts(html)).toEqual(['individual', 'graduate', 'brand']);
    expect(sessions(html)).toEqual(['individual', 'brand-shoot']);

    await db
      .update(photoPlacements)
      .set({ isVisible: false })
      .where(eq(photoPlacements.spot, 'portraits.brand'));
    await without();
  });

  it('loads only the first photo of the page right away, and knows every size', async () => {
    await place('portraits.graduates', 'one');
    await place('portraits.graduates', 'two');
    await place('portraits.brand', 'three');

    const html = await render(PortraitsPage);
    expect(all(html, /<img[^>]* loading="(\w+)"/g)).toEqual(['eager', 'lazy', 'lazy']);
    expect(html.match(/<img[^>]* width="1200" height="800"/g)).toHaveLength(3);
  });
});

describe('with nothing to show', () => {
  it('leads to the contact form, without empty groups', async () => {
    const html = await render(PortraitsPage);
    expect(headings(html)).toEqual(['Sessions']);
    expect(html).toContain('Send me a message');
    expect(html).not.toMatch(/<img|<figure|85\+/);
  });

  it('still works when the database fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db, 'select').mockImplementation(() => {
      throw new Error('no connection');
    });
    expect(await render(CouplesPage)).toContain('Send me a message');
    expect(log).toHaveBeenCalledWith(
      'Failed to load the services of /couples:',
      expect.anything()
    );
  });
});

it('shows one testimonial, only on the pages it suits', async () => {
  testimonials.push(
    { quote: 'First', name: 'A', pages: ['families'] },
    { quote: 'Second', name: 'B', pages: ['families', 'couples'] }
  );
  const families = await render(FamiliesPage);
  expect(families).toContain('First');
  expect(families).not.toContain('Second');
  expect(await render(CouplesPage)).toContain('Second');
  expect(await render(PortraitsPage)).not.toContain('<figure');
});
