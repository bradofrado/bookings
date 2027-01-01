import { describe, expect, it } from 'vitest';
import { createBookingRequest, getActiveServices } from '@/lib/actions/booking.actions';
import { db } from '@/lib/db';
import { bookingRequests, bookingServices } from '@/lib/db/schema';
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
