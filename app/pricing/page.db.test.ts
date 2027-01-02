import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import PricingPage from '@/app/pricing/page';
import { SessionPage } from '@/components/site/session-page';
import { faq } from '@/content/faq';
import { db } from '@/lib/db';
import { bookingServices, photoPlacements, photos } from '@/lib/db/schema';
import { getInquiryFormOptions } from '@/lib/inquiries/form-options';
import type { PhotoSpotKey } from '@/lib/photos/spots';
import { servicePages } from '@/lib/services/pages';
import type { InsertBookingService } from '@/lib/types/booking.types';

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

const render = async () => renderToStaticMarkup(await PricingPage());

const all = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map((match) => match[1]);

/** What the page says about each service, such as "Couple, $100 · 40 min". */
const services = (html: string) =>
  [...html.matchAll(/<li[^>]*><h3[^>]*>(.*?)<\/h3><p[^>]*>(.*?)<\/p>/g)].map(
    ([, label, details]) => `${label}, ${details}`
  );

describe('/pricing', () => {
  it('shows every service once, as on its own page and the contact form, with a button that chooses it', async () => {
    await addService('couple', { label: 'Couple', page: 'couples', price: 10000 });
    await addService('big', { label: 'Big', page: 'families', price: 20000, duration: 75, displayOrder: 2 });
    await addService('small', { label: 'Small', page: 'families', displayOrder: 1 });
    await addService('individual', { label: 'Individual', page: 'portraits' });
    await addService('old', { page: 'couples', isActive: false });

    const html = await render();

    const { serviceGroups } = await getInquiryFormOptions();
    const onForm = serviceGroups!.flatMap((group) => group.services);
    expect(services(html)).toEqual([
      'Couple, $100 · 40 min',
      'Small, $150 · 40 min',
      'Big, $200 · 75 min',
      'Individual, $150 · 40 min',
    ]);
    expect(services(html).map((text) => text.replace(' ·', ','))).toEqual(
      onForm.map(({ label }) => label)
    );
    const ownPages = await Promise.all(
      servicePages.map(({ key }) =>
        SessionPage({ title: '', intro: '', galleries: [], page: key })
      )
    );
    expect(services(html)).toEqual(
      ownPages.flatMap((page) => services(renderToStaticMarkup(page)))
    );
    expect(all(html, /href="\/contact\?service=([^"]*)"/g)).toEqual(
      onForm.map(({ value }) => value)
    );
  });

  it('leaves out a group with no services, and still alternates the sides', async () => {
    await addService('couple', { page: 'couples' });
    await addService('individual', { page: 'portraits' });
    await place('pricing.banner', 'banner');
    await place('pricing.couples', 'couples');
    await place('pricing.families', 'families');
    await place('pricing.portraits', 'portraits');
    await place('pricing.cta', 'closing');

    const html = await render();

    expect(all(html, /<img[^>]* alt="([^"]*)"/g)).toEqual([
      'banner',
      'couples',
      'portraits',
      'closing',
    ]);
    expect(all(html, /(md:flex-row(?:-reverse)?)"/g)).toEqual([
      'md:flex-row',
      'md:flex-row-reverse',
    ]);
  });

  it('shows Brand Shoot only while its gallery has a visible photo', async () => {
    await addService('brand-shoot', { page: 'portraits', requiresGallery: 'portraits.brand' });
    await place('portraits.brand', 'hidden', false);
    expect(services(await render())).toEqual([]);

    await place('portraits.brand', 'visible');
    expect(services(await render())).toEqual(['brand-shoot, $150 · 40 min']);
  });

  it('shows all eight questions, each with an answer', async () => {
    const html = await render();
    expect(faq).toHaveLength(8);
    for (const { question, answer } of faq) {
      expect(answer).not.toBe('');
      expect(html).toContain(question);
    }
  });
});
