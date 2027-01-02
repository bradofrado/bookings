import { render as renderEmail } from '@react-email/render';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { BookingUpdateEmail } from '@/components/email/booking-update-email';
import { getMainDate } from '@/lib/bookings/details';
import type { BookingRequestWithDetails } from '@/lib/types/booking.types';
import { BookingDetails } from './booking-details';

const full: BookingRequestWithDetails = {
  id: 1, name: 'Ana', email: 'ana@example.com', phone: '801-555-0100', contactMethod: 'text',
  serviceId: null, locationId: null, requestedDate: null, requestedTime: null,
  preferredDates: [
    { date: '2030-01-15', timeOfDay: 'morning' },
    { date: '2030-01-22', timeOfDay: 'flexible' },
  ],
  datesFlexible: false, preferredLocations: [{ id: 1, name: 'Park' }, { id: 2, name: 'Lake' }],
  otherLocation: 'A barn', instagramHandle: '@ana', referralSource: 'A friend',
  scheduledDate: null, scheduledTime: null, ipHash: null, status: 'pending', notes: 'Hello\nthere',
  customLocation: false, confirmedAt: null, createdAt: new Date('2030-01-02T05:30:00Z'),
  updatedAt: new Date('2030-01-02T05:30:00Z'), service: null, location: null,
};
const render = (changes: Partial<BookingRequestWithDetails> = {}) =>
  renderToStaticMarkup(<BookingDetails booking={{ ...full, ...changes }} />);

describe('BookingDetails', () => {
  it('shows everything from the contact form', () => {
    const html = render();
    for (const text of [
      'Text', 'Something else', 'Tuesday, January 15, 2030, morning',
      'Tuesday, January 22, 2030, any time of day', 'Park', 'Lake', 'Own idea: A barn',
      'A friend', 'Hello\nthere', 'href="mailto:ana@example.com"', 'href="tel:8015550100"',
      'href="https://www.instagram.com/ana/"', '@ana',
    ]) {
      expect(html).toContain(text);
    }
  });

  it('shows the requested date and time of an old booking', () => {
    const html = render({
      requestedDate: '2030-01-16', requestedTime: '17:00:00', preferredDates: null,
    });
    expect(html).toContain('Wednesday, January 16, 2030');
    expect(html).toContain('5:00 PM');
    expect(html).not.toContain('Instagram');
  });

  it('does not link to text that is not a handle', () => {
    const html = render({ instagramHandle: 'javascript:alert(1)' });
    expect(html).toContain('javascript:alert(1)');
    expect(html).not.toContain('href="javascript');
    expect(html).not.toContain('instagram.com');
  });
});

describe('dates', () => {
  const zone = process.env.TZ;
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it.each(['America/Denver', 'Europe/London', 'Asia/Tokyo'])('are the same in %s', async (timeZone) => {
    process.env.TZ = timeZone;
    expect(new Date(0).getTimezoneOffset()).toBe(
      { 'America/Denver': 420, 'Europe/London': -60, 'Asia/Tokyo': -540 }[timeZone]
    );
    const session = { scheduledDate: '2030-01-15', scheduledTime: '17:30:00' };

    expect(getMainDate({ ...full, ...session })).toEqual({ date: 'Jan 15, 2030', detail: '5:30 PM' });
    expect(render(session)).toContain('Tuesday, January 15, 2030');
    // The moment when it arrived, in Denver.
    expect(render()).toMatch(/Jan 1, 2030, 10:30\sPM/);

    const email = await renderEmail(
      <BookingUpdateEmail
        kind="confirmed" name="Ana" serviceName="Couple" note=""
        session={{ date: '2030-01-15', time: '17:30:00' }}
      />
    );
    expect(email).toContain('Tuesday, January 15, 2030');
    expect(email).toContain('5:30 PM');
  });
});
