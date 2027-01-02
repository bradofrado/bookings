import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ContactPage from '@/app/contact/page';
import ThankYouPage, { metadata as thankYouMetadata } from '@/app/contact/thank-you/page';
import { db } from '@/lib/db';
import {
  bookingAvailability,
  bookingLocations,
  bookingServices,
  photoPlacements,
  photos,
} from '@/lib/db/schema';
import { makeUser, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));
vi.mock('@/lib/supabase/constants', () => ({ SUPABASE_SECRET_KEY: 'test-secret' }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), redirect: vi.fn() }));
// These have their own tests, and the header is async, which
// renderToStaticMarkup cannot wait for.
vi.mock('@/components/site-header', () => ({ SiteHeader: () => null }));
vi.mock('@/components/site-footer', () => ({ SiteFooter: () => null }));
// The real one only accepts addresses in the Blob store of the site.
vi.mock('next/image', async () => {
  const { createElement } = await import('react');
  return {
    default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }),
  };
});

async function render(query: { service?: string | string[] } = {}) {
  return renderToStaticMarkup(await ContactPage({ searchParams: Promise.resolve(query) }));
}

const select = (html: string) => html.match(/<select.*<\/select>/)![0];
const chosen = (html: string) => select(html).match(/value="([^"]*)" selected/)?.[1];
/** The days of the calendar that are not disabled. */
const openDays = (html: string) =>
  [...html.matchAll(/<button([^>]*name="day"[^>]*)>.*?class="sr-only">([^<]*)</g)]
    .filter(([, attributes]) => !attributes.includes('disabled=""'))
    .map(([, , day]) => day);

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date('2030-01-15T05:30:00Z'), toFake: ['Date'] });
  signInAs(null);
  await db.insert(bookingServices).values([
    {
      value: 'brand-shoot', label: 'Brand Shoot', price: 15000, duration: 60,
      page: 'portraits', requiresGallery: 'portraits.brand',
    },
    { value: 'couple', label: 'Couple', price: 12500, duration: 40, page: 'couples' },
    { value: 'event', label: 'Event', price: 30000, duration: 90 },
    { value: 'old', label: 'Old', price: 10000, duration: 40, page: 'couples', isActive: false },
  ]);
  await db.insert(bookingLocations).values([
    { value: 'park', name: 'Park' },
    { value: 'closed', name: 'Closed', isActive: false },
  ]);
  await db
    .insert(bookingAvailability)
    .values({ dayOfWeek: 2, startTime: '17:00:00', endTime: '18:00:00' });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('/contact', () => {
  it('offers the services by page, the active locations and the open days', async () => {
    const html = await render();

    expect(select(html)).toContain(
      '<optgroup label="Couples"><option value="couple">Couple, $125, 40 min</option></optgroup>' +
        '<option value="event">Event, $300, 90 min</option>' +
        '<option value="something-else">Something else</option>'
    );
    expect(html).not.toMatch(/Old|Closed|Loading/);
    expect(html).toContain('get your photos within 3 days');
    expect(html).toContain('Park');
    expect(openDays(html)).toEqual([
      'Tuesday, January 15, 2030', 'Tuesday, January 22, 2030', 'Tuesday, January 29, 2030',
    ]);
  });

  it('offers Brand Shoot only once its gallery has a visible photo', async () => {
    await db
      .insert(photos)
      .values({ url: 'https://blob.example/a.jpg', pathname: 'a.jpg', alt: 'A', width: 1, height: 1 });
    await db
      .insert(photoPlacements)
      .values({ spot: 'portraits.brand', photoId: 1, isVisible: false });
    const hidden = await render({ service: 'brand-shoot' });
    expect(hidden).not.toContain('Brand Shoot');
    expect(chosen(hidden)).toBe('');

    await db.update(photoPlacements).set({ isVisible: true });
    const shown = await render({ service: 'brand-shoot' });
    expect(select(shown)).toContain('<optgroup label="Portraits">');
    expect(chosen(shown)).toBe('brand-shoot');
  });

  it('chooses the service in the address, and ignores a wrong one', async () => {
    expect(chosen(await render({ service: 'couple' }))).toBe('couple');
    for (const service of ['unknown', 'old', '', ['couple', 'event']]) {
      expect(chosen(await render({ service }))).toBe('');
    }
  });

  it('fills in the name and email of signed-in people', async () => {
    signInAs(makeUser({ user_metadata: { full_name: 'Ana Client' } }));
    const html = await render();
    expect(html).toContain('value="Ana Client"');
    expect(html).toContain('value="user@example.com"');

    // People can change their own metadata.
    signInAs(makeUser({ user_metadata: { full_name: { first: 'Ana' } } }));
    expect(await render()).toContain('value="user@example.com"');
  });

  it('still works, and shows the email address, when the database fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db, 'select').mockImplementation(() => {
      throw new Error('no connection');
    });

    const html = await render({ service: 'couple' });
    expect(html).toContain('The list of sessions could not be loaded.');
    expect(html).toContain('The list of locations could not be loaded.');
    expect(html).toContain('The open days of this month could not be loaded.');
    expect(html).toContain('href="mailto:hello@comeadow.com"');
    expect(select(html)).toContain('Something else');
    expect(html).toContain('Somewhere else');
    expect(html).toContain('type="submit"');
  });
});

it('/contact/thank-you says that it is a request, and stays out of search engines', async () => {
  const html = renderToStaticMarkup(await ThankYouPage());
  expect(html).toContain('This is a request, not a booking yet.');
  expect(html).toContain('a receipt is on its way');
  expect(html).toContain('What happens next');
  expect(html).toContain('get your photos within 3 days');
  expect(thankYouMetadata.robots).toEqual({ index: false });
});
