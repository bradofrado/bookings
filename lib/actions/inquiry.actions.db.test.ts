import { readFileSync } from 'node:fs';
import { render } from '@react-email/render';
import { sql } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInquiry } from '@/lib/actions/inquiry.actions';
import { db } from '@/lib/db';
import {
  bookingAvailability,
  bookingAvailabilityExceptions,
  bookingLocations,
  bookingRequests,
  bookingServices,
  photoPlacements,
  photos,
} from '@/lib/db/schema';
import type { InquiryInput } from '@/lib/inquiries/schema';
import type { InsertBookingRequest } from '@/lib/types/booking.types';
import { sendEmail, sentEmails } from '@/tests/mocks/send-email';

const request = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock('next/headers', () => ({ headers: async () => request.headers }));
vi.mock('@/lib/supabase/constants', () => ({ SUPABASE_SECRET_KEY: 'test-secret' }));

const TRY_LATER = 'Please try again later, or email hello@comeadow.com.';
const ADDRESS = '203.0.113.7';

// January 2030: the 15th and 22nd are Tuesdays, the 16th is a Wednesday.
const valid: InquiryInput = {
  name: 'Ana Client',
  email: 'ana@example.com',
  contactMethod: 'text',
  phone: '555-0100',
  service: 'couple',
  locationIds: [2, 1],
  otherLocation: 'A barn',
  dates: [
    { date: '2030-01-22', timeOfDay: 'evening' },
    { date: '2030-01-15', timeOfDay: 'flexible' },
  ],
  instagram: '@ana',
  referral: 'A friend',
  message: 'Hello\nthere',
};
const on = (date: string): Partial<InquiryInput> => ({ dates: [{ date, timeOfDay: 'morning' }] });

const send = (change: Partial<InquiryInput> = {}) => createInquiry({ ...valid, ...change });
const rows = () => db.select().from(bookingRequests).orderBy(bookingRequests.id);

async function expectRefused(change: Partial<InquiryInput>, field: keyof InquiryInput) {
  expect(await send(change)).toMatchObject({
    success: false,
    fieldErrors: { [field]: expect.any(String) },
  });
  expect(await rows()).toEqual([]);
  expect(sentEmails).toEqual([]);
}

beforeEach(async () => {
  // 22:30 on Monday, January 14 in Denver. Only Date is replaced, so the
  // database and its clock work as usual.
  vi.useFakeTimers({ now: new Date('2030-01-15T05:30:00Z'), toFake: ['Date'] });
  request.headers = new Headers({ 'x-forwarded-for': ADDRESS });

  await db.insert(bookingServices).values([
    { value: 'couple', label: 'Couple', price: 10000, duration: 40 },
    { value: 'old', label: 'Old', price: 10000, duration: 40, isActive: false },
    {
      value: 'brand-shoot', label: 'Brand Shoot', price: 15000, duration: 60,
      requiresGallery: 'portraits.brand',
    },
  ]);
  await db.insert(bookingLocations).values([
    { value: 'park', name: 'Park', displayOrder: 1 },
    { value: 'lake', name: 'Lake', displayOrder: 2 },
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

describe('createInquiry', () => {
  it('saves everything that the client sent', async () => {
    expect(await send()).toEqual({ success: true });

    expect(await rows()).toMatchObject([
      {
        name: 'Ana Client',
        email: 'ana@example.com',
        phone: '555-0100',
        contactMethod: 'text',
        serviceId: 1,
        locationId: null,
        requestedDate: null,
        requestedTime: null,
        preferredDates: valid.dates,
        datesFlexible: false,
        preferredLocations: [{ id: 1, name: 'Park' }, { id: 2, name: 'Lake' }],
        otherLocation: 'A barn',
        instagramHandle: '@ana',
        referralSource: 'A friend',
        scheduledDate: null,
        scheduledTime: null,
        status: 'pending',
        notes: 'Hello\nthere',
      },
    ]);
  });

  it('saves a request with as little as possible', async () => {
    const result = await createInquiry({
      name: 'Ana', email: 'ana@example.com', contactMethod: 'email', service: 'something-else',
      otherLocation: 'A barn', datesFlexible: true, message: 'Hello',
    });

    expect(result).toEqual({ success: true });
    expect(await rows()).toMatchObject([
      {
        phone: null, serviceId: null, preferredDates: null, datesFlexible: true,
        preferredLocations: null, instagramHandle: null, referralSource: null,
      },
    ]);
  });

  it('applies the shared rules, and names the field', async () => {
    await expectRefused({ phone: '' }, 'phone');
    await expectRefused({ email: 'wrong' }, 'email');
  });

  it('refuses a service that is not public', async () => {
    await expectRefused({ service: 'unknown' }, 'service');
    await expectRefused({ service: 'old' }, 'service');
  });

  it('refuses Brand Shoot until its gallery has a visible photo', async () => {
    await expectRefused({ service: 'brand-shoot' }, 'service');

    await db
      .insert(photos)
      .values({ url: 'https://blob.example/a.jpg', pathname: 'a.jpg', alt: 'A', width: 1, height: 1 });
    await db.insert(photoPlacements).values({ spot: 'portraits.brand', photoId: 1 });
    expect(await send({ service: 'brand-shoot' })).toEqual({ success: true });
  });

  it('refuses a location that is hidden or missing', async () => {
    await expectRefused({ locationIds: [1, 3] }, 'locationIds');
    await expectRefused({ locationIds: [99] }, 'locationIds');
  });

  it('refuses a day without hours', async () => {
    await expectRefused(on('2030-01-16'), 'dates');
  });

  it('refuses a day that is blacked out', async () => {
    await db
      .insert(bookingAvailabilityExceptions)
      .values({ date: '2030-01-22', type: 'blackout', allDay: true });
    await expectRefused({}, 'dates');
  });

  it('uses the day in Denver when it is already tomorrow in UTC', async () => {
    // Give Monday hours, so that only the date itself can be wrong.
    await db
      .insert(bookingAvailability)
      .values({ dayOfWeek: 1, startTime: '17:00:00', endTime: '18:00:00' });

    await expectRefused(on('2030-01-14'), 'dates');
    expect(await send(on('2030-01-15'))).toEqual({ success: true });
  });

  it('answers without details when the database fails, and logs no personal details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db, 'transaction').mockRejectedValueOnce(
      new Error('Failed query: insert ... params: ana@example.com', {
        cause: Object.assign(new Error('Key (email)=(ana@example.com)'), { code: '23505' }),
      })
    );

    expect(await send()).toMatchObject({ success: false, fieldErrors: {} });
    expect(JSON.stringify(log.mock.calls)).toContain('23505');
    expect(JSON.stringify(log.mock.calls)).not.toContain('ana@');
    expect(sentEmails).toEqual([]);
  });
});

describe('the emails', () => {
  const html = (index: number) => render(sentEmails[index].react!);

  it('tells the owner everything, and replies go to the client', async () => {
    await send();

    expect(sentEmails[0]).toMatchObject({
      to: 'bookings@example.com',
      replyTo: 'ana@example.com',
      subject: 'New booking request #1 from Ana Client',
    });
    const email = await html(0);
    for (const text of [
      'ana@example.com', '555-0100', 'Couple', 'Park', 'Lake', 'A barn', '@ana', 'A friend',
      'Tuesday, January 22, 2030, evening', 'Tuesday, January 15, 2030, any time of day',
      'href="http://localhost:3000/ops"',
    ]) {
      expect(email).toContain(text);
    }
    expect(email).toMatch(/Hello<br\s*\/?>(<!-- -->)?there/);
  });

  it('sends the client a receipt that says it is only a request', async () => {
    await send();

    expect(sentEmails).toHaveLength(2);
    expect(sentEmails[1].to).toBe('ana@example.com');
    const email = await html(1);
    expect(email).toContain('This is a request, not a booking yet.');
    expect(email).toContain('booked only once I confirm it');
    expect(email).toContain('Couple');
    expect(email).toContain('Tuesday, January 22, 2030');
    // The form must not send a stranger somebody else's text.
    expect(email).not.toContain('Hello');
  });

  it('never turns what the client typed into HTML', async () => {
    const tag = '<a href="https://evil.example">x</a>';
    await send({ name: tag, otherLocation: tag, instagram: tag, referral: tag, message: tag });

    for (const email of [await html(0), await html(1)]) {
      expect(email).toContain('&lt;a href=');
      expect(email).not.toContain('<a href="https://evil.example"');
    }
  });

  it.each([
    [
      'returns an error',
      async () => ({
        data: null,
        error: { name: 'validation_error' as const, message: 'bad ana@example.com', statusCode: 422 },
        headers: null,
      }),
    ],
    [
      'throws',
      async () => {
        throw new Error('no connection for ana@example.com');
      },
    ],
  ])('keeps the request when sending %s', async (_, failure) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    sendEmail.mockImplementationOnce(failure);

    expect(await send()).toEqual({ success: true });

    expect(await rows()).toHaveLength(1);
    // The other email is still sent.
    expect(sentEmails.map(({ to }) => to)).toEqual(['ana@example.com']);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).toContain('#1');
    expect(JSON.stringify(log.mock.calls)).not.toContain('ana@');
  });
});

describe('spam', () => {
  const addRows = (count: number, values: Partial<InsertBookingRequest>, minutesAgo = 1) =>
    db.insert(bookingRequests).values(
      Array.from({ length: count }, (_, index) => ({
        name: 'Earlier',
        email: `earlier-${index}@example.com`,
        createdAt: sql`localtimestamp - make_interval(mins => ${minutesAgo}::int)` as never,
        ...values,
      }))
    );

  it('answers a bot as if it worked, and does nothing', async () => {
    expect(await send({ website: 'https://spam.example' })).toEqual({ success: true });
    expect(await createInquiry({ website: 'x' } as InquiryInput)).toEqual({ success: true });

    expect(await rows()).toEqual([]);
    expect(sentEmails).toEqual([]);
  });

  it('allows 3 requests an hour for one email address', async () => {
    await addRows(2, { email: 'Ana@Example.com' });
    await addRows(3, { email: 'ana@example.com' }, 61);

    expect(await send()).toEqual({ success: true });
    expect(await send()).toEqual({ success: false, error: TRY_LATER, fieldErrors: {} });

    expect(await rows()).toHaveLength(6);
    expect(sentEmails).toHaveLength(2);
    expect(await send({ email: 'bea@example.com' })).toEqual({ success: true });
  });

  it('allows 5 requests an hour for one network address', async () => {
    for (let index = 0; index < 5; index++) {
      expect(await send({ email: `client-${index}@example.com` })).toEqual({ success: true });
    }
    expect(await send({ email: 'new@example.com' })).toMatchObject({ error: TRY_LATER });

    request.headers = new Headers({ 'x-forwarded-for': '203.0.113.8' });
    expect(await send({ email: 'new@example.com' })).toEqual({ success: true });

    request.headers = new Headers({ 'x-forwarded-for': ADDRESS });
    await db.update(bookingRequests).set({
      createdAt: sql`localtimestamp - interval '61 minutes'`,
    });
    expect(await send({ email: 'new@example.com' })).toEqual({ success: true });
  });

  it('counts requests that arrive at the same moment', async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => send()));

    expect(results.filter(({ success }) => success)).toHaveLength(3);
    expect(await rows()).toHaveLength(3);
  });

  it('stores a hash instead of the network address', async () => {
    await send();
    const [row] = await rows();

    expect(row.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(ADDRESS);
  });
});

describe('the migration', () => {
  const statements = readFileSync('drizzle/migrations/0004_add_inquiries.sql', 'utf8').split(
    '--> statement-breakpoint'
  );

  /** Runs the migration on the old table with these bookings, then undoes everything. */
  async function migrateWith(bookings: [status: string, time: string][]) {
    const undo = new Error('undo');
    let result: Record<string, unknown>[] = [];
    await db
      .transaction(async (tx) => {
        await tx.execute(sql`alter table booking_requests
          drop column contact_method, drop column preferred_dates, drop column dates_flexible,
          drop column preferred_locations, drop column other_location, drop column instagram_handle,
          drop column referral_source, drop column scheduled_date, drop column scheduled_time,
          drop column ip_hash,
          alter column phone set not null, alter column service_id set not null,
          alter column requested_date set not null, alter column requested_time set not null`);
        for (const [status, time] of bookings) {
          await tx.execute(sql`insert into booking_requests
            (name, email, phone, service_id, location_id, requested_date, requested_time, status)
            values ('Old', 'old@example.com', '555', 1, 1, '2026-03-01', ${time}::time, ${status})`);
        }
        for (const statement of statements) await tx.execute(sql.raw(statement));
        result = [
          ...(await tx.execute(sql`select status, location_id, requested_date::text, requested_time,
            scheduled_date::text, scheduled_time, dates_flexible from booking_requests order by id`)),
        ];
        throw undo;
      })
      .catch((error) => {
        if (error !== undo) throw error;
      });
    return result;
  }

  it('keeps every row, and schedules those that were confirmed or completed', async () => {
    const old = {
      location_id: 1, requested_date: '2026-03-01', requested_time: '17:00:00',
      dates_flexible: false,
    };
    const scheduled = { scheduled_date: '2026-03-01', scheduled_time: '17:00:00' };
    const notScheduled = { scheduled_date: null, scheduled_time: null };

    expect(
      await migrateWith([
        ['pending', '17:00'], ['confirmed', '17:00'], ['cancelled', '17:00'], ['completed', '17:00'],
      ])
    ).toEqual([
      { status: 'pending', ...old, ...notScheduled },
      { status: 'confirmed', ...old, ...scheduled },
      { status: 'cancelled', ...old, ...notScheduled },
      { status: 'completed', ...old, ...scheduled },
    ]);
  });

  it('stops without changes when two confirmed bookings clash', async () => {
    await expect(migrateWith([['confirmed', '17:00'], ['confirmed', '17:00']])).rejects.toThrow();
    expect(await rows()).toEqual([]);
  });

  it('refuses a second confirmed session at the same time', async () => {
    const session = {
      name: 'Ana', email: 'ana@example.com', scheduledDate: '2030-01-15', scheduledTime: '17:00:00',
    };
    await db.insert(bookingRequests).values([
      { ...session, status: 'confirmed' },
      { ...session, status: 'completed' },
      { ...session, status: 'cancelled' },
      // Confirmed in /ops before a time can be set there.
      { name: 'A', email: 'a@example.com', status: 'confirmed' },
      { name: 'B', email: 'b@example.com', status: 'confirmed' },
    ]);

    await expect(
      db.insert(bookingRequests).values({ ...session, status: 'confirmed' })
    ).rejects.toThrow();
  });
});
