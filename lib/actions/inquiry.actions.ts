'use server';

import { headers } from 'next/headers';
import { and, eq, gt, inArray, sql } from 'drizzle-orm';
import { InquiryNotificationEmail } from '@/components/email/inquiry-notification-email';
import { InquiryReceiptEmail } from '@/components/email/inquiry-receipt-email';
import { getAvailableSlots } from '@/lib/actions/booking.actions';
import { formatDateText } from '@/lib/dates';
import { db } from '@/lib/db';
import { bookingLocations, bookingRequests } from '@/lib/db/schema';
import { BOOKING_NOTIFICATION_EMAIL } from '@/lib/email/booking-notification-email';
import { sendEmail } from '@/lib/email/send-email';
import { getIpHash } from '@/lib/inquiries/ip-hash';
import {
  getFieldErrors,
  inquirySchema,
  SOMETHING_ELSE,
  type InquiryFieldErrors,
  type InquiryInput,
  type PreferredDate,
} from '@/lib/inquiries/schema';
import { getPublicServices } from '@/lib/services/queries';
import { getSiteUrl } from '@/lib/site-url';
import { site } from '@/lib/site';
import type { InsertBookingRequest } from '@/lib/types/booking.types';

const MAX_PER_EMAIL = 3;
const MAX_PER_ADDRESS = 5;

export type CreateInquiryResult =
  | { success: true }
  /** `fieldErrors` is empty when the problem is not in one field. */
  | { success: false; error: string; fieldErrors: InquiryFieldErrors };

const fail = (error: string, fieldErrors: InquiryFieldErrors = {}) =>
  ({ success: false, error, fieldErrors }) as const;

const failFields = (fieldErrors: InquiryFieldErrors) =>
  fail('Please check the marked fields.', fieldErrors);

/**
 * Names an error without its message, because the message of a failed query
 * holds everything that the client typed.
 */
function describeError(error: unknown): string {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  const { name, code } = (cause ?? {}) as { name?: string; code?: string };
  return [name ?? 'Unknown error', code].filter(Boolean).join(' ');
}

/** The first problem with the dates, or undefined when all have working hours. */
async function checkDates(dates: PreferredDate[]): Promise<string | undefined> {
  const results = await Promise.all(dates.map(({ date }) => getAvailableSlots(date)));
  for (const [index, result] of results.entries()) {
    if (!result.success) throw new Error(result.error);
    if (result.data.isBlackedOut || result.data.slots.length === 0) {
      return `${formatDateText(dates[index].date)} is not available. Please choose another date.`;
    }
  }
}

/** Saves the request, or returns null when there were too many in the last hour. */
async function saveWithinLimits(values: InsertBookingRequest): Promise<number | null> {
  return db.transaction(async (tx) => {
    // One at a time, so that requests sent at the same moment count each other.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('createInquiry'))`);

    // created_at has no time zone, so compare it with a clock that has none.
    const lastHour = gt(bookingRequests.createdAt, sql`localtimestamp - interval '1 hour'`);
    const sameEmail = eq(sql`lower(${bookingRequests.email})`, values.email.toLowerCase());
    if ((await tx.$count(bookingRequests, and(lastHour, sameEmail))) >= MAX_PER_EMAIL) {
      return null;
    }
    if (values.ipHash) {
      const sameAddress = eq(bookingRequests.ipHash, values.ipHash);
      if ((await tx.$count(bookingRequests, and(lastHour, sameAddress))) >= MAX_PER_ADDRESS) {
        return null;
      }
    }

    const [{ id }] = await tx
      .insert(bookingRequests)
      .values(values)
      .returning({ id: bookingRequests.id });
    return id;
  });
}

/** The request is already saved, so a failure is only logged. */
async function sendOrLog(
  bookingId: number,
  kind: 'notification' | 'receipt',
  request: Parameters<typeof sendEmail>[0]
) {
  try {
    // Resend returns most errors instead of throwing them.
    const { error } = await sendEmail(request);
    if (error) throw error;
  } catch (error) {
    console.error(`Failed to send the ${kind} of booking #${bookingId}:`, describeError(error));
  }
}

/** Saves a message from the contact form as a booking request. Open to everyone. */
export async function createInquiry(input: InquiryInput): Promise<CreateInquiryResult> {
  // Only bots fill in the hidden field. Do not tell them that it failed.
  if (input?.website) return { success: true };

  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) return failFields(getFieldErrors(parsed.error));
  const inquiry = parsed.data;

  try {
    const dates = inquiry.datesFlexible ? [] : inquiry.dates;
    const [services, locations, datesError, requestHeaders] = await Promise.all([
      getPublicServices(),
      inquiry.locationIds.length === 0
        ? []
        : db
            .select({ id: bookingLocations.id, name: bookingLocations.name })
            .from(bookingLocations)
            .where(
              and(
                inArray(bookingLocations.id, inquiry.locationIds),
                eq(bookingLocations.isActive, true)
              )
            )
            .orderBy(bookingLocations.displayOrder, bookingLocations.id),
      checkDates(dates),
      headers(),
    ]);

    const service = services.find(({ value }) => value === inquiry.service);
    const fieldErrors: InquiryFieldErrors = {};
    if (!service && inquiry.service !== SOMETHING_ELSE) {
      fieldErrors.service = 'This session is no longer offered. Please choose another.';
    }
    if (locations.length < new Set(inquiry.locationIds).size) {
      fieldErrors.locationIds = 'A location is no longer offered. Please choose another.';
    }
    if (datesError) fieldErrors.dates = datesError;
    if (Object.keys(fieldErrors).length > 0) return failFields(fieldErrors);

    const bookingId = await saveWithinLimits({
      name: inquiry.name,
      email: inquiry.email,
      phone: inquiry.phone || null,
      contactMethod: inquiry.contactMethod,
      serviceId: service?.id ?? null,
      preferredDates: dates.length > 0 ? dates : null,
      datesFlexible: inquiry.datesFlexible,
      preferredLocations: locations.length > 0 ? locations : null,
      otherLocation: inquiry.otherLocation || null,
      instagramHandle: inquiry.instagram || null,
      referralSource: inquiry.referral || null,
      notes: inquiry.message,
      ipHash: getIpHash(requestHeaders),
    });
    if (bookingId === null) {
      return fail(`Please try again later, or email ${site.email}.`);
    }

    const summary = {
      name: inquiry.name,
      serviceName: service?.label ?? 'Something else',
      dates,
      locationNames: locations.map(({ name }) => name),
      otherLocation: inquiry.otherLocation,
    };
    await Promise.all([
      sendOrLog(bookingId, 'notification', {
        to: BOOKING_NOTIFICATION_EMAIL,
        replyTo: inquiry.email,
        subject: `New booking request #${bookingId} from ${inquiry.name}`,
        react: InquiryNotificationEmail({
          ...summary,
          bookingId,
          email: inquiry.email,
          contactMethod: inquiry.contactMethod,
          phone: inquiry.phone,
          instagram: inquiry.instagram,
          referral: inquiry.referral,
          message: inquiry.message,
          opsUrl: `${getSiteUrl()}/ops`,
        }),
      }),
      sendOrLog(bookingId, 'receipt', {
        to: inquiry.email,
        subject: 'Your request has arrived',
        react: InquiryReceiptEmail(summary),
      }),
    ]);

    return { success: true };
  } catch (error) {
    console.error('Failed to save a contact form message:', describeError(error));
    return fail(`Your message could not be sent. Please try again, or email ${site.email}.`);
  }
}
