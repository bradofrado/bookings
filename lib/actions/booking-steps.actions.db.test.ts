import { render } from '@react-email/render';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as stepActions from '@/lib/actions/booking-steps.actions';
import { getAvailableTimeSlotsForBooking } from '@/lib/actions/booking.actions';
import type { SessionInput } from '@/lib/bookings/schema';
import { db } from '@/lib/db';
import {
  bookingAvailability,
  bookingLocations,
  bookingRequests,
  bookingServices,
} from '@/lib/db/schema';
import type { InsertBookingRequest } from '@/lib/types/booking.types';
import { sendEmail, sentEmails } from '@/tests/mocks/send-email';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const {
  cancelBooking, completeBooking, confirmBooking, reopenBooking, rescheduleBooking,
  resendBookingEmail,
} = stepActions;

const OLD = 1;
const FULL = 2;
const SOMETHING_ELSE = 3;

const requests: InsertBookingRequest[] = [
  {
    name: 'Old Client', email: 'old@example.com', phone: '555-0100', serviceId: 1, locationId: 1,
    requestedDate: '2030-01-16', requestedTime: '17:00:00',
  },
  {
    name: 'Ana Client', email: 'ana@example.com', contactMethod: 'email', serviceId: 1,
    preferredDates: [{ date: '2030-01-15', timeOfDay: 'evening' }],
    preferredLocations: [{ id: 1, name: 'Park' }], otherLocation: 'A barn', notes: 'Hello',
  },
  {
    name: 'Else Client', email: 'else@example.com', contactMethod: 'email', datesFlexible: true,
    otherLocation: 'A beach', notes: 'Hello',
  },
];

const session: SessionInput = {
  serviceId: 1, date: '2030-01-15', time: '17:30', locationId: 1, sendEmail: true,
  note: 'Bring a coat',
};
const quiet = { sendEmail: false };

const getRow = async (id: number) =>
  (await db.select().from(bookingRequests).where(eq(bookingRequests.id, id)))[0];
const readRows = () => db.select().from(bookingRequests).orderBy(bookingRequests.id);
const html = (index: number) => render(sentEmails[index].react!);

const query = vi.spyOn(db.$client, 'unsafe');
const transaction = vi.spyOn(db.$client, 'begin');

beforeEach(async () => {
  signInAs(adminUser);
  await db.insert(bookingServices).values([
    { value: 'couple', label: 'Couple', price: 15000, duration: 40 },
    { value: 'family', label: 'Family', price: 20000, duration: 60 },
  ]);
  await db.insert(bookingLocations).values([
    { value: 'park', name: 'Park', address: '1 Park Road' },
    { value: 'lake', name: 'Lake' },
  ]);
  await db.insert(bookingRequests).values(requests);
  vi.mocked(revalidatePath).mockClear();
  sendEmail.mockClear();
});
afterEach(() => {
  vi.mocked(console.error).mockRestore?.();
});

describe('someone who is not an admin', () => {
  const calls: { [Name in keyof typeof stepActions]: Parameters<(typeof stepActions)[Name]> } = {
    confirmBooking: [OLD, session],
    rescheduleBooking: [OLD, session],
    cancelBooking: [OLD, { sendEmail: true }],
    completeBooking: [OLD],
    reopenBooking: [OLD],
    resendBookingEmail: [OLD, 'confirmed', ''],
  };
  // Comes from the module, so an action that is added later is tested as well.
  const names = Object.keys(stepActions) as (keyof typeof stepActions)[];

  it('has test arguments for every action', () => {
    expect(Object.keys(calls).sort()).toEqual([...names].sort());
  });

  describe.each(notAdmins)('%s', (_, user) => {
    it.each(names)('is refused by %s', async (name) => {
      const before = await readRows();
      signInAs(user);
      query.mockClear();
      transaction.mockClear();

      const action = stepActions[name] as (...args: unknown[]) => Promise<unknown>;
      expect(await action(...calls[name])).toEqual({ success: false, error: 'Not authorized' });

      expect(query).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
      expect(sendEmail).not.toHaveBeenCalled();
      expect(await readRows()).toEqual(before);
    });
  });
});

describe('confirming', () => {
  it.each([
    ['an old booking', OLD],
    ['a full request', FULL],
    ['a "Something else" request', SOMETHING_ELSE],
  ])('saves the final details of %s', async (_, id) => {
    const result = await confirmBooking(id, session);

    const saved = {
      status: 'confirmed', serviceId: 1, locationId: 1,
      scheduledDate: '2030-01-15', scheduledTime: '17:30:00', confirmedAt: expect.any(Date),
      // What the client asked for stays.
      requestedDate: requests[id - 1].requestedDate ?? null,
      preferredDates: requests[id - 1].preferredDates ?? null,
      otherLocation: requests[id - 1].otherLocation ?? null,
    };
    expect(result).toMatchObject({
      success: true, email: 'sent',
      data: { ...saved, service: { label: 'Couple' }, location: { name: 'Park' } },
    });
    expect(await getRow(id)).toMatchObject(saved);
    expect(revalidatePath).toHaveBeenCalledWith('/ops');
    expect(sentEmails.map(({ to }) => to)).toEqual([requests[id - 1].email]);
  });

  it('saves a typed location without one from the list', async () => {
    await confirmBooking(OLD, { ...session, locationId: null, otherLocation: ' The  old mill ' });

    expect(await getRow(OLD)).toMatchObject({ locationId: null, otherLocation: 'The old mill' });
    expect(await html(0)).toContain('The old mill');
    expect(await html(0)).not.toContain('1 Park Road');
  });

  it.each([
    ['no service', { serviceId: NaN }, 'Please choose a service.'],
    ['an unknown service', { serviceId: 99 }, 'This service no longer exists.'],
    ['no date', { date: '' }, 'Please choose a valid date.'],
    ['a day that does not exist', { date: '2030-02-30' }, 'Please choose a valid date.'],
    ['no time', { time: '' }, 'Please choose a valid time.'],
    ['a time that does not exist', { time: '25:00' }, 'Please choose a valid time.'],
    ['no location', { locationId: null, otherLocation: ' ' }, 'Please choose or type a location.'],
    ['an unknown location', { locationId: 99 }, 'This location no longer exists.'],
    ['a long note', { note: 'a'.repeat(2001) }, 'Please keep the note to 2,000 characters'],
  ])('refuses %s', async (_, change, error) => {
    const before = await readRows();

    const result = await confirmBooking(FULL, { ...session, ...change });

    expect(result).toEqual({ success: false, error: expect.stringContaining(error) });
    expect(await readRows()).toEqual(before);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('refuses a choice about the email that is missing', async () => {
    const input = { ...session, sendEmail: undefined } as unknown as SessionInput;
    expect(await confirmBooking(FULL, input)).toMatchObject({ success: false });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it.each(['1; drop table', -1, 1.5, null])('refuses the id %s', async (id) => {
    expect(await confirmBooking(id as number, session)).toMatchObject({ success: false });
    expect(await completeBooking(id as number)).toMatchObject({ success: false });
  });

  it('says when the booking does not exist', async () => {
    expect(await confirmBooking(99, session)).toEqual({
      success: false, error: expect.stringContaining('no longer exists'),
    });
  });

  it('refuses a time that is taken, and names the session', async () => {
    await confirmBooking(OLD, { ...session, ...quiet });

    expect(await confirmBooking(FULL, session)).toEqual({
      success: false,
      error:
        'Old Client (booking #1) already has a confirmed session on Tuesday, January 15, 2030 ' +
        'at 5:30 PM. Please choose another time.',
    });
    expect(await getRow(FULL)).toMatchObject({ status: 'pending', scheduledDate: null });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('lets only one of two bookings have a time at the same moment', async () => {
    const results = await Promise.all([
      confirmBooking(OLD, session),
      confirmBooking(FULL, session),
    ]);

    expect(results.filter(({ success }) => success)).toHaveLength(1);
    expect(results.find(({ success }) => !success)).toMatchObject({
      error: expect.stringContaining('already has a confirmed session'),
    });
    expect((await readRows()).filter(({ status }) => status === 'confirmed')).toHaveLength(1);
    expect(sentEmails).toHaveLength(1);
  });

  it('confirms one booking once when two admins do it at the same moment', async () => {
    const results = await Promise.all([
      confirmBooking(FULL, session),
      confirmBooking(FULL, { ...session, time: '18:30' }),
    ]);

    expect(results.filter(({ success }) => success)).toHaveLength(1);
    expect(results.find(({ success }) => !success)).toMatchObject({
      error: expect.stringContaining('already confirmed'),
    });
    expect(sentEmails).toHaveLength(1);
  });

  it('sets the time of a booking that was confirmed without one', async () => {
    await db.update(bookingRequests).set({ status: 'confirmed' });

    expect(await rescheduleBooking(OLD, session)).toMatchObject({ success: false });
    expect(await confirmBooking(OLD, session)).toMatchObject({ success: true });
  });
});

describe('rescheduling', () => {
  beforeEach(async () => {
    await confirmBooking(FULL, { ...session, ...quiet });
  });

  it('replaces the details and keeps the booking confirmed', async () => {
    const before = await getRow(FULL);

    expect(
      await rescheduleBooking(FULL, {
        ...session, serviceId: 2, locationId: 2, date: '2030-01-22', time: '09:00',
      })
    ).toMatchObject({ success: true, email: 'sent' });

    expect(await getRow(FULL)).toMatchObject({
      status: 'confirmed', serviceId: 2, locationId: 2, confirmedAt: before.confirmedAt,
      scheduledDate: '2030-01-22', scheduledTime: '09:00:00',
    });
    // The time it had is free.
    expect(await confirmBooking(OLD, session)).toMatchObject({ success: true });
  });

  it('can keep the time and change only the place', async () => {
    expect(await rescheduleBooking(FULL, { ...session, locationId: 2 })).toMatchObject({
      success: true,
    });
  });

  it('refuses a time that is taken', async () => {
    await confirmBooking(OLD, { ...session, ...quiet, time: '09:00' });

    expect(await rescheduleBooking(FULL, { ...session, time: '09:00' })).toMatchObject({
      error: expect.stringContaining('Old Client (booking #1)'),
    });
    expect(await getRow(FULL)).toMatchObject({ scheduledTime: '17:30:00' });
  });

  it('is only for confirmed bookings', async () => {
    expect(await rescheduleBooking(OLD, session)).toMatchObject({
      success: false, error: expect.stringContaining('already pending'),
    });
  });
});

describe('cancelling, completing and reopening', () => {
  it('cancelling frees the time and remembers it', async () => {
    await confirmBooking(FULL, { ...session, ...quiet });

    expect(await cancelBooking(FULL, quiet)).toMatchObject({ success: true, email: 'skipped' });

    expect(await getRow(FULL)).toMatchObject({
      status: 'cancelled', scheduledDate: '2030-01-15', scheduledTime: '17:30:00',
    });
    expect(await confirmBooking(OLD, session)).toMatchObject({ success: true });
  });

  it('reopening frees the time, and the booking can be confirmed again', async () => {
    await confirmBooking(FULL, { ...session, ...quiet });

    expect(await reopenBooking(FULL)).toMatchObject({ success: true, email: 'skipped' });

    expect(await getRow(FULL)).toMatchObject({
      status: 'pending', scheduledDate: null, scheduledTime: null, confirmedAt: null,
    });
    expect(await confirmBooking(OLD, { ...session, ...quiet })).toMatchObject({ success: true });
    expect(await confirmBooking(FULL, { ...session, time: '18:30' })).toMatchObject({
      success: true,
    });
  });

  it('completes a confirmed booking without an email', async () => {
    await confirmBooking(FULL, { ...session, ...quiet });

    expect(await completeBooking(FULL)).toMatchObject({ success: true, email: 'skipped' });

    expect(await getRow(FULL)).toMatchObject({
      status: 'completed', scheduledDate: '2030-01-15',
    });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('refuses steps that do not fit the status', async () => {
    expect(await completeBooking(FULL)).toMatchObject({ success: false });
    expect(await reopenBooking(FULL)).toMatchObject({ success: false });

    await cancelBooking(FULL, quiet);
    expect(await cancelBooking(FULL, { sendEmail: true })).toMatchObject({ success: false });
    expect(await confirmBooking(FULL, session)).toMatchObject({ success: false });
    expect(sendEmail).not.toHaveBeenCalled();

    expect(await reopenBooking(FULL)).toMatchObject({ success: true });
  });
});

describe('the emails', () => {
  it('sends nothing unless it is chosen', async () => {
    const change = { ...session, ...quiet };
    expect(await confirmBooking(FULL, change)).toMatchObject({ email: 'skipped' });
    expect(await rescheduleBooking(FULL, change)).toMatchObject({ email: 'skipped' });
    expect(await cancelBooking(FULL, quiet)).toMatchObject({ email: 'skipped' });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('sends one for each change, to the client, with replies to the owner', async () => {
    await confirmBooking(FULL, session);
    await rescheduleBooking(FULL, { ...session, date: '2030-01-22', time: '09:00' });
    await cancelBooking(FULL, { sendEmail: true, note: 'Sorry,\nsnow' });

    const common = { to: 'ana@example.com', replyTo: 'bookings@example.com' };
    expect(sentEmails).toMatchObject([
      { ...common, subject: 'Your session is confirmed' },
      { ...common, subject: 'Your session has changed' },
      { ...common, subject: 'Your session is cancelled' },
    ]);

    const [confirmed, rescheduled, cancelled] = await Promise.all([html(0), html(1), html(2)]);
    for (const text of [
      'Couple', '$150', '40 minutes', 'Tuesday, January 15, 2030', '5:30 PM', 'Park',
      '1 Park Road', 'Bring a coat',
    ]) {
      expect(confirmed).toContain(text);
    }
    expect(rescheduled).toContain('They replace the ones I sent you before.');
    expect(rescheduled).toContain('Tuesday, January 22, 2030');
    expect(rescheduled).toContain('9:00 AM');
    expect(rescheduled).not.toContain('January 15');
    expect(cancelled).toContain(
      'Your session on Tuesday, January 22, 2030 at 9:00 AM is cancelled.'
    );
    expect(cancelled).toMatch(/Sorry,<br\s*\/?>(<!-- -->)?snow/);
  });

  it('does not call a request a session when it is cancelled', async () => {
    await cancelBooking(OLD, { sendEmail: true });

    expect(sentEmails[0].subject).toBe('Your session request is cancelled');
    expect(await html(0)).not.toContain('2030');
  });

  it('never turns text into HTML', async () => {
    const tag = '<a href="https://evil.example">x</a>';
    await db.update(bookingRequests).set({ name: tag });
    await confirmBooking(FULL, { ...session, locationId: null, otherLocation: tag, note: tag });

    expect(await html(0)).toContain('&lt;a href=');
    expect(await html(0)).not.toContain('<a href="https://evil.example"');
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
  ])('keeps the change when sending %s, and can send it again', async (_, failure) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    sendEmail.mockImplementationOnce(failure);

    expect(await confirmBooking(FULL, session)).toMatchObject({ success: true, email: 'failed' });
    expect(await getRow(FULL)).toMatchObject({ status: 'confirmed' });
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).not.toContain('ana@');

    expect(await resendBookingEmail(FULL, 'confirmed', session.note!)).toMatchObject({
      success: true, email: 'sent',
    });
    expect(sentEmails).toMatchObject([
      { to: 'ana@example.com', subject: 'Your session is confirmed' },
    ]);
    expect(await html(0)).toContain('Bring a coat');
    // Resend drops the second one if the first did arrive.
    const [first, second] = sendEmail.mock.calls.map(([request]) => request.idempotencyKey);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });

  it('does not send again what is no longer true', async () => {
    await confirmBooking(FULL, { ...session, ...quiet });
    expect(await resendBookingEmail(FULL, 'cancelled', '')).toMatchObject({ success: false });

    await cancelBooking(FULL, quiet);
    expect(await resendBookingEmail(FULL, 'confirmed', '')).toMatchObject({ success: false });
    expect(await resendBookingEmail(FULL, 'hello' as 'confirmed', '')).toMatchObject({
      success: false,
    });
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

it('the old booking form offers times by the final time of a confirmed session', async () => {
  // January 16 and 23, 2030 are Wednesdays.
  await db
    .insert(bookingAvailability)
    .values({ dayOfWeek: 3, startTime: '17:00:00', endTime: '19:00:00' });
  const getTimes = async (day: number) => {
    const result = await getAvailableTimeSlotsForBooking(new Date(2030, 0, day));
    return result.success && result.data.timeSlots;
  };
  expect(await getTimes(16)).toEqual(['6:00 PM']);

  await confirmBooking(OLD, { ...session, ...quiet, date: '2030-01-23', time: '18:00' });

  expect(await getTimes(16)).toEqual(['5:00 PM', '6:00 PM']);
  expect(await getTimes(23)).toEqual(['5:00 PM']);
});
