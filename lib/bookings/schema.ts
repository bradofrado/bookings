import { z } from 'zod';
import { isDateText } from '../dates';
import { line } from '../inquiries/schema';

/** The rules for what the admin enters, for the browser and the server. */

export const MAX_NOTE = 2000;

export const bookingIdSchema = z.number().int().positive();

const emailChoice = {
  /** Whether the client gets an email about the change. */
  sendEmail: z.boolean(),
  /** From the admin to the client. It is only in the email, and not saved. */
  note: z
    .string()
    .trim()
    .max(MAX_NOTE, `Please keep the note to ${MAX_NOTE.toLocaleString('en-US')} characters or fewer.`)
    .default(''),
};

export const cancelSchema = z.object(emailChoice);
export type CancelInput = z.input<typeof cancelSchema>;

export const sessionSchema = z
  .object({
    serviceId: z.number({ message: 'Please choose a service.' }).int().positive(),
    /** `YYYY-MM-DD` */
    date: z.string().refine(isDateText, 'Please choose a valid date.'),
    /** `HH:MM`, 24 hours */
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Please choose a valid time.'),
    /** Empty when the location is typed in. */
    locationId: z.number().int().positive().nullable(),
    /** Ignored when there is a `locationId`. */
    otherLocation: line(300).default(''),
    ...emailChoice,
  })
  .refine(({ locationId, otherLocation }) => locationId !== null || otherLocation, {
    path: ['otherLocation'],
    message: 'Please choose or type a location.',
  });
export type SessionInput = z.input<typeof sessionSchema>;

/** The emails that tell a client about a change. */
export const bookingEmailKinds = ['confirmed', 'rescheduled', 'cancelled'] as const;
export type BookingEmailKind = (typeof bookingEmailKinds)[number];
