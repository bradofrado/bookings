import 'server-only';
import { between, eq } from 'drizzle-orm';
import { getDayOfWeek, getDaysBetween } from '@/lib/dates';
import { db } from '@/lib/db';
import { bookingAvailability, bookingAvailabilityExceptions } from '@/lib/db/schema';
import type {
  BookingAvailability,
  BookingAvailabilityException,
} from '@/lib/types/booking.types';

export interface DayHours {
  slots: { startTime: string; endTime: string }[];
  isBlackedOut: boolean;
}

/**
 * The working hours of each day from `first` to `last`, both `YYYY-MM-DD` and
 * included. Loads them together, however many days there are.
 */
export async function getHoursByDay(
  first: string,
  last: string
): Promise<Map<string, DayHours>> {
  const [exceptions, availability] = await Promise.all([
    db
      .select()
      .from(bookingAvailabilityExceptions)
      .where(between(bookingAvailabilityExceptions.date, first, last)),
    db.select().from(bookingAvailability).where(eq(bookingAvailability.isActive, true)),
  ]);

  return new Map(
    getDaysBetween(first, last).map((day) => [
      day,
      getHours(
        day,
        availability,
        exceptions.filter(({ date }) => date === day)
      ),
    ])
  );
}

function getHours(
  day: string,
  availability: BookingAvailability[],
  exceptions: BookingAvailabilityException[]
): DayHours {
  const blackouts = exceptions.filter(({ type }) => type === 'blackout');
  if (blackouts.some(({ allDay }) => allDay)) return { slots: [], isBlackedOut: true };

  // Custom hours replace the usual ones.
  for (const { type, startTime, endTime } of exceptions) {
    if (type === 'customHours' && startTime && endTime) {
      return { slots: [{ startTime, endTime }], isBlackedOut: false };
    }
  }

  const slots = availability
    .filter(
      ({ dayOfWeek, effectiveFrom, effectiveUntil }) =>
        dayOfWeek === getDayOfWeek(day) &&
        (!effectiveFrom || effectiveFrom <= day) &&
        (!effectiveUntil || effectiveUntil >= day)
    )
    .map(({ startTime, endTime }) => ({ startTime, endTime }))
    // A blackout for part of the day removes every slot that it touches.
    .filter(
      (slot) =>
        !blackouts.some(
          ({ startTime, endTime }) =>
            startTime && endTime && slot.startTime < endTime && slot.endTime > startTime
        )
    );
  return { slots, isBlackedOut: false };
}
