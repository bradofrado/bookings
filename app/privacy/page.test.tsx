import { renderToStaticMarkup } from 'react-dom/server';
import { getTableColumns } from 'drizzle-orm';
import { expect, it, vi } from 'vitest';
import { bookingRequests } from '@/lib/db/schema';
import PrivacyPage from './page';

vi.mock('@/components/site-header', () => ({ SiteHeader: () => null }));
vi.mock('@/components/site-footer', () => ({ SiteFooter: () => null }));

const html = renderToStaticMarkup(<PrivacyPage />);

it('says who handles the details, and how to have them deleted', () => {
  for (const name of ['Vercel', 'Supabase', 'Resend', 'Google']) {
    expect(html).toContain(`>${name}</strong>`);
  }
  expect(html).toContain('href="mailto:hello@comeadow.com"');
  expect(html.match(/<h1/g)).toHaveLength(1);
});

/** Each column of a booking request, with the words that cover it. */
const covered: Record<keyof typeof bookingRequests.$inferSelect, string | null> = {
  name: 'your name',
  email: 'email address',
  phone: 'your phone number',
  contactMethod: 'how you prefer to be contacted',
  serviceId: 'the session, places and dates',
  locationId: 'its date, time and place',
  requestedDate: 'session, date, time, place and notes',
  requestedTime: 'session, date, time, place and notes',
  preferredDates: 'the session, places and dates',
  datesFlexible: 'the session, places and dates',
  preferredLocations: 'the session, places and dates',
  otherLocation: 'the session, places and dates',
  customLocation: 'session, date, time, place and notes',
  instagramHandle: 'your Instagram handle',
  referralSource: 'how you heard about me',
  scheduledDate: 'its date, time and place',
  scheduledTime: 'its date, time and place',
  ipHash: 'a code made from your network (IP) address',
  notes: 'your message',
  // Nothing about the person.
  id: null,
  status: null,
  confirmedAt: null,
  createdAt: null,
  updatedAt: null,
};

it('covers every column of a booking request', () => {
  // When this fails, add the new column to content/privacy.ts and then here.
  expect(Object.keys(covered).sort()).toEqual(
    Object.keys(getTableColumns(bookingRequests)).sort()
  );
  for (const words of Object.values(covered)) {
    if (words) expect(html).toContain(words);
  }
});
