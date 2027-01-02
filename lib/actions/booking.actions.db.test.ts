import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createBookingRequest,
  getActiveServices,
  getAvailableDays,
  getAvailableSlots,
} from '@/lib/actions/booking.actions';
import { db } from '@/lib/db';
import {
  bookingAvailability,
  bookingAvailabilityExceptions,
  bookingRequests,
  bookingServices,
} from '@/lib/db/schema';
import { sentEmails } from '@/tests/mocks/send-email';

const couple = { value: 'couple', label: 'Couple', price: 10000, duration: 40 };

describe('booking actions', () => {
  it('creates and reads a service', async () => {
    await db.insert(bookingServices).values(couple);

    const result = await getActiveServices();

    expect(result).toMatchObject({ success: true, data: [{ id: 1, ...couple }] });
  });

  it('starts each test with empty tables', async () => {
    expect(await db.select().from(bookingServices)).toEqual([]);
  });

  it('saves a booking request and records its emails without sending them', async () => {
    await db.insert(bookingServices).values(couple);

    const result = await createBookingRequest({
      name: 'Test Client',
      email: 'client@example.com',
      phone: '555-0100',
      service: 'couple',
      location: '',
      customLocation: true,
      date: new Date(2030, 0, 15),
      time: '5:00 PM',
    });

    expect(result).toEqual({ success: true, data: { id: 1 } });
    expect(await db.select().from(bookingRequests)).toMatchObject([
      { requestedDate: '2030-01-15', requestedTime: '17:00:00', status: 'pending' },
    ]);
    expect(sentEmails.map((email) => email.subject)).toEqual([
      'Booking Request Confirmation',
      'New Booking Request - #1',
    ]);
    expect(sentEmails[0].to).toBe('client@example.com');
  });
});

describe('working hours', () => {
  const evening = { startTime: '17:00:00', endTime: '18:00:00' };
  const morning = { startTime: '07:00:00', endTime: '08:00:00' };
  const blackout = { type: 'blackout', allDay: true };

  beforeEach(() => {
    // 22:30 on Monday, January 14, 2030 in Denver.
    vi.useFakeTimers({ now: new Date('2030-01-15T05:30:00Z'), toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('offers the days after today in Denver that have hours', async () => {
    // Mondays and Tuesdays. The 14th is today.
    await db.insert(bookingAvailability).values([
      { dayOfWeek: 1, ...evening },
      { dayOfWeek: 2, ...evening },
      { dayOfWeek: 3, ...evening, isActive: false },
    ]);

    expect(await getAvailableDays('2030-01')).toEqual({
      success: true,
      data: ['2030-01-15', '2030-01-21', '2030-01-22', '2030-01-28', '2030-01-29'],
    });
    expect(await getAvailableDays('2029-12')).toEqual({ success: true, data: [] });
  });

  it('follows blackouts, custom hours and the dates that hours apply to', async () => {
    await db.insert(bookingAvailability).values([
      { dayOfWeek: 2, ...evening, effectiveFrom: '2030-02-05', effectiveUntil: '2030-02-26' },
    ]);
    await db.insert(bookingAvailabilityExceptions).values([
      { date: '2030-02-12', ...blackout },
      // Touches the only slot of the day.
      { date: '2030-02-19', type: 'blackout', startTime: '17:30:00', endTime: '19:00:00' },
      { date: '2030-02-20', type: 'customHours', ...morning },
      { date: '2030-02-21', type: 'customHours', ...morning },
      { date: '2030-02-21', ...blackout },
    ]);

    expect(await getAvailableDays('2030-02')).toEqual({
      success: true,
      data: ['2030-02-05', '2030-02-20', '2030-02-26'],
    });
  });

  it('gives the slots that a blackout for part of the day leaves', async () => {
    await db
      .insert(bookingAvailability)
      .values([{ dayOfWeek: 2, ...morning }, { dayOfWeek: 2, ...evening }]);
    await db
      .insert(bookingAvailabilityExceptions)
      .values({ date: '2030-01-22', type: 'blackout', ...evening });

    expect(await getAvailableSlots('2030-01-22')).toEqual({
      success: true,
      data: { slots: [morning], isBlackedOut: false },
    });
  });

  it('loads a month with two queries, not one for each day', async () => {
    const query = vi.spyOn(db.$client, 'unsafe');
    await getAvailableDays('2030-02');
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('refuses anything that is not a month', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const month of ['2030-13', "2030-01'", '', null as never]) {
      expect(await getAvailableDays(month)).toMatchObject({ success: false });
    }
    expect(log).toHaveBeenCalledTimes(4);
  });
});
