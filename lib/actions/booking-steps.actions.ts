'use server';

import { and, eq, ne } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  BookingUpdateEmail,
  getBookingUpdateSubject,
} from '@/components/email/booking-update-email';
import { requireAdmin } from '@/lib/auth/admin';
import { getFinalLocation, getServiceLabel, getSession } from '@/lib/bookings/details';
import {
  bookingEmailKinds,
  bookingIdSchema,
  cancelSchema,
  sessionSchema,
  type BookingEmailKind,
  type CancelInput,
  type SessionInput,
} from '@/lib/bookings/schema';
import { getBookingSteps, type BookingStep } from '@/lib/bookings/steps';
import { formatDateText, formatTimeText } from '@/lib/dates';
import { db } from '@/lib/db';
import { bookingLocations, bookingRequests, bookingServices } from '@/lib/db/schema';
import { describeError } from '@/lib/describe-error';
import { BOOKING_NOTIFICATION_EMAIL } from '@/lib/email/booking-notification-email';
import { sendEmail } from '@/lib/email/send-email';
import type { BookingRequestWithDetails, InsertBookingRequest } from '@/lib/types/booking.types';
import { formatPrice } from '@/lib/utils';

export type BookingResult =
  | {
      success: true;
      data: BookingRequestWithDetails;
      /** `failed` means that the booking is saved, but the client was not told. */
      email: 'sent' | 'failed' | 'skipped';
    }
  | { success: false; error: string };

/** A problem whose message can be shown to the admin as it is. */
class BookingError extends Error {
  name = 'BookingError';
}

const RELOAD = 'Reload the page to see the latest.';

function parse<Schema extends z.ZodTypeAny>(schema: Schema, input: unknown): z.output<Schema> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new BookingError(parsed.error.issues[0].message);
  return parsed.data;
}

/** Shows problems that the admin can solve, and logs the others. */
async function run(action: () => Promise<BookingResult>): Promise<BookingResult> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof BookingError) return { success: false, error: error.message };
    console.error('Failed to change a booking:', describeError(error));
    return { success: false, error: 'The booking could not be changed. Please try again.' };
  }
}

/** Changes the booking, unless someone else already changed it in another way. */
async function takeStep(
  id: number,
  step: BookingStep,
  values: Partial<InsertBookingRequest>
): Promise<BookingRequestWithDetails> {
  const booking = await db.transaction(async (tx) => {
    // The lock makes a second admin wait, and then see the new status.
    const [current] = await tx
      .select({ status: bookingRequests.status, scheduledDate: bookingRequests.scheduledDate })
      .from(bookingRequests)
      .where(eq(bookingRequests.id, id))
      .for('update');
    if (!current) throw new BookingError(`This booking no longer exists. ${RELOAD}`);
    if (!getBookingSteps(current).includes(step)) {
      throw new BookingError(`This booking is already ${current.status}. ${RELOAD}`);
    }

    await tx
      .update(bookingRequests)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(bookingRequests.id, id));
    return tx.query.bookingRequests.findFirst({
      where: eq(bookingRequests.id, id),
      with: { service: true, location: true },
    });
  });
  revalidatePath('/ops');
  return booking!;
}

/** Whether the database refused a second confirmed session at the same time. */
function isTimeTaken(error: unknown): boolean {
  const { code, constraint_name } = ((error as Error | undefined)?.cause ?? {}) as {
    code?: string;
    constraint_name?: string;
  };
  return code === '23505' && constraint_name === 'booking_requests_confirmed_time_unique';
}

/** Says who has the time. */
async function describeTakenTime(id: number, date: string, time: string): Promise<string> {
  const [other] = await db
    .select({ id: bookingRequests.id, name: bookingRequests.name })
    .from(bookingRequests)
    .where(
      and(
        ne(bookingRequests.id, id),
        eq(bookingRequests.status, 'confirmed'),
        eq(bookingRequests.scheduledDate, date),
        eq(bookingRequests.scheduledTime, time)
      )
    );
  const who = other ? `${other.name} (booking #${other.id})` : 'Another client';
  return `${who} already has a confirmed session on ${formatDateText(date)} at ${formatTimeText(time)}. Please choose another time.`;
}

/** The booking is already saved, so a failure is only reported. */
async function emailClient(
  booking: BookingRequestWithDetails,
  kind: BookingEmailKind,
  note: string
): Promise<'sent' | 'failed'> {
  const session = getSession(booking);
  try {
    // Resend returns most errors instead of throwing them.
    const { error } = await sendEmail({
      to: booking.email,
      replyTo: BOOKING_NOTIFICATION_EMAIL,
      subject: getBookingUpdateSubject({ kind, session }),
      // The same for a second try, in case the first one did arrive.
      idempotencyKey: `booking-${booking.id}-${kind}-${booking.updatedAt.getTime()}`,
      react: BookingUpdateEmail({
        kind,
        name: booking.name,
        session,
        serviceName: getServiceLabel(booking),
        price: booking.service ? formatPrice(booking.service.price) : undefined,
        duration: booking.service?.duration,
        location: getFinalLocation(booking),
        note,
      }),
    });
    if (error) throw error;
    return 'sent';
  } catch (error) {
    console.error(`Failed to send the ${kind} email of booking #${booking.id}:`, describeError(error));
    return 'failed';
  }
}

async function setSession(
  step: 'confirm' | 'reschedule',
  id: number,
  input: SessionInput
): Promise<BookingResult> {
  return run(async () => {
    const bookingId = parse(bookingIdSchema, id);
    const session = parse(sessionSchema, input);

    const { serviceId, locationId, date, time } = session;
    const [services, locations] = await Promise.all([
      db.$count(bookingServices, eq(bookingServices.id, serviceId)),
      locationId === null ? 1 : db.$count(bookingLocations, eq(bookingLocations.id, locationId)),
    ]);
    if (!services) throw new BookingError(`This service no longer exists. ${RELOAD}`);
    if (!locations) throw new BookingError(`This location no longer exists. ${RELOAD}`);

    let booking: BookingRequestWithDetails;
    try {
      booking = await takeStep(bookingId, step, {
        serviceId,
        locationId,
        // With a location from the list, this stays the client's own idea.
        ...(locationId === null && { otherLocation: session.otherLocation }),
        scheduledDate: date,
        scheduledTime: time,
        ...(step === 'confirm' && { status: 'confirmed', confirmedAt: new Date() }),
      });
    } catch (error) {
      if (!isTimeTaken(error)) throw error;
      throw new BookingError(await describeTakenTime(bookingId, date, time));
    }

    const kind = step === 'confirm' ? 'confirmed' : 'rescheduled';
    const email = session.sendEmail ? await emailClient(booking, kind, session.note) : 'skipped';
    return { success: true, data: booking, email };
  });
}

/** Sets the final service, date, time and location of a request. */
export async function confirmBooking(id: number, input: SessionInput): Promise<BookingResult> {
  const auth = await requireAdmin();
  if (!auth.success) return auth;
  return setSession('confirm', id, input);
}

/** Changes the details of a confirmed session. */
export async function rescheduleBooking(id: number, input: SessionInput): Promise<BookingResult> {
  const auth = await requireAdmin();
  if (!auth.success) return auth;
  return setSession('reschedule', id, input);
}

/** Frees the time. The booking keeps it, to show which session was cancelled. */
export async function cancelBooking(id: number, input: CancelInput): Promise<BookingResult> {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return run(async () => {
    const bookingId = parse(bookingIdSchema, id);
    const choice = parse(cancelSchema, input);
    const booking = await takeStep(bookingId, 'cancel', { status: 'cancelled' });
    const email = choice.sendEmail
      ? await emailClient(booking, 'cancelled', choice.note)
      : 'skipped';
    return { success: true, data: booking, email };
  });
}

/** The session took place. */
export async function completeBooking(id: number): Promise<BookingResult> {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return run(async () => {
    const bookingId = parse(bookingIdSchema, id);
    const booking = await takeStep(bookingId, 'complete', { status: 'completed' });
    return { success: true, data: booking, email: 'skipped' };
  });
}

/** Makes it a request again, without a final time. */
export async function reopenBooking(id: number): Promise<BookingResult> {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return run(async () => {
    const bookingId = parse(bookingIdSchema, id);
    const booking = await takeStep(bookingId, 'reopen', {
      status: 'pending',
      scheduledDate: null,
      scheduledTime: null,
      confirmedAt: null,
    });
    return { success: true, data: booking, email: 'skipped' };
  });
}

/** Tries an email again that failed, with the booking as it is now. */
export async function resendBookingEmail(
  id: number,
  kind: BookingEmailKind,
  note: string
): Promise<BookingResult> {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return run(async () => {
    const bookingId = parse(bookingIdSchema, id);
    const emailKind = parse(z.enum(bookingEmailKinds), kind);
    const { note: text } = parse(cancelSchema, { sendEmail: true, note });

    const booking = await db.query.bookingRequests.findFirst({
      where: eq(bookingRequests.id, bookingId),
      with: { service: true, location: true },
    });
    // Someone may have changed it since, and then the email would be wrong.
    const fits =
      emailKind === 'cancelled'
        ? booking?.status === 'cancelled'
        : booking?.status === 'confirmed' && getSession(booking);
    if (!booking || !fits) throw new BookingError(`This booking has changed. ${RELOAD}`);

    return { success: true, data: booking, email: await emailClient(booking, emailKind, text) };
  });
}
