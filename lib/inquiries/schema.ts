import { z } from 'zod';
import { getTodayInDenver, isDateText } from '../dates';

/**
 * The rules of the contact form, for the browser and the server. The server
 * also checks what only the database knows: see lib/actions/inquiry.actions.ts.
 */

export const contactMethods = ['text', 'email'] as const;
export type ContactMethod = (typeof contactMethods)[number];

export const timesOfDay = ['morning', 'evening', 'flexible'] as const;
export type TimeOfDay = (typeof timesOfDay)[number];

/** As they read after a date. */
export const timeOfDayLabels: Record<TimeOfDay, string> = {
  morning: 'morning',
  evening: 'evening',
  flexible: 'any time of day',
};

/** What `booking_requests.preferred_dates` holds. */
export interface PreferredDate {
  /** `YYYY-MM-DD` */
  date: string;
  timeOfDay: TimeOfDay;
}

/** What `booking_requests.preferred_locations` holds. */
export interface PreferredLocation {
  id: number;
  name: string;
}

/** The value of `service` for people who want none of the services. */
export const SOMETHING_ELSE = 'something-else';

export const MAX_PREFERRED_DATES = 3;

/** One line of text. Line breaks become spaces, because names go in subjects. */
export const line = (max: number) =>
  z
    .string()
    .transform((text) => text.replace(/\s+/g, ' ').trim())
    .pipe(z.string().max(max, `Please use ${max} characters or fewer.`));

// `refine` instead of `z.enum`, which would hide the errors of other fields.
const isContactMethod = (value: string): value is ContactMethod =>
  (contactMethods as readonly string[]).includes(value);

export const inquirySchema = z
  .object({
    name: line(255).refine(Boolean, 'Please enter your name.'),
    email: line(255).pipe(z.string().email('Please enter a valid email address.')),
    contactMethod: z
      .string()
      .refine(isContactMethod, 'Please choose how you would like to be contacted.'),
    /** Required only when `contactMethod` is `text`. */
    phone: line(50).default(''),
    /** The `value` of a service, or `SOMETHING_ELSE`. */
    service: z.string().min(1, 'Please choose what you are interested in.'),
    locationIds: z.array(z.number().int().positive()).max(100).default([]),
    /** The client's own idea. */
    otherLocation: line(300).default(''),
    dates: z
      .array(z.object({ date: z.string(), timeOfDay: z.enum(timesOfDay) }))
      .default([]),
    /** The client has no dates in mind. Any `dates` are then ignored. */
    datesFlexible: z.boolean().default(false),
    instagram: line(100).default(''),
    referral: line(300).default(''),
    message: z
      .string()
      .trim()
      .min(1, 'Please write a short message.')
      .max(5000, 'Please use 5,000 characters or fewer.'),
    /** Hidden from people. Only bots fill it in. */
    website: z.string().optional(),
  })
  .superRefine((inquiry, context) => {
    const addError = (field: InquiryField, message: string) =>
      context.addIssue({ code: 'custom', path: [field], message });

    if (inquiry.contactMethod === 'text' && !inquiry.phone) {
      addError('phone', 'Please enter a phone number, so that we can text you.');
    }

    if (inquiry.locationIds.length === 0 && !inquiry.otherLocation) {
      addError('locationIds', 'Please choose a location or suggest your own.');
    }

    if (inquiry.datesFlexible) return;
    const dates = inquiry.dates.map(({ date }) => date);
    if (dates.length === 0) {
      addError('dates', 'Please choose a date, or say that you are flexible.');
    } else if (dates.length > MAX_PREFERRED_DATES) {
      addError('dates', `Please choose up to ${MAX_PREFERRED_DATES} dates.`);
    } else if (!dates.every(isDateText)) {
      addError('dates', 'Please choose a valid date.');
    } else if (new Set(dates).size < dates.length) {
      addError('dates', 'Please choose different dates.');
    } else if (dates.some((date) => date <= getTodayInDenver())) {
      addError('dates', 'Please choose dates after today.');
    }
  });

/** What the form sends. */
export type InquiryInput = z.input<typeof inquirySchema>;
/** What is left once it is checked. */
export type Inquiry = z.output<typeof inquirySchema>;

export type InquiryField = keyof InquiryInput;
export type InquiryFieldErrors = Partial<Record<InquiryField, string>>;

/** The first error of each field. */
export function getFieldErrors(error: z.ZodError): InquiryFieldErrors {
  const errors: InquiryFieldErrors = {};
  for (const { path, message } of error.issues) {
    errors[path[0] as InquiryField] ??= message;
  }
  return errors;
}
