import { getDayOfWeek } from '../dates';
import type { BookingAvailability, BookingAvailabilityException } from '../types/booking.types';

interface Schedule {
  availability: BookingAvailability[];
  exceptions: BookingAvailabilityException[];
}

interface Hours {
  startTime: string | null;
  endTime: string | null;
}

/**
 * Why a session at this time would be unusual, or undefined when it would not.
 * Hours come from the same rules as `getAvailableSlots`, but a blackout for part
 * of a day only matters here when the session starts in it.
 */
export function getTimeWarning(
  date: string,
  time: string,
  { availability, exceptions }: Schedule
): string | undefined {
  if (!date) return;
  const isInside = ({ startTime, endTime }: Hours) =>
    // Both have leading zeros, so they compare as text.
    !!startTime && !!endTime && startTime.slice(0, 5) <= time && time < endTime.slice(0, 5);

  const today = exceptions.filter((exception) => exception.date === date);
  const blackouts = today.filter(({ type }) => type === 'blackout');
  if (blackouts.some(({ allDay }) => allDay)) return 'This date is blacked out.';
  if (time && blackouts.some(isInside)) return 'This time is blacked out.';

  const customHours = today.find(
    ({ type, startTime, endTime }) => type === 'customHours' && startTime && endTime
  );
  const hours: Hours[] = customHours
    ? [customHours]
    : availability.filter(
        (slot) =>
          slot.isActive &&
          slot.dayOfWeek === getDayOfWeek(date) &&
          (!slot.effectiveFrom || slot.effectiveFrom <= date) &&
          (!slot.effectiveUntil || slot.effectiveUntil >= date)
      );
  if (hours.length === 0) return 'This day has no working hours.';
  if (time && !hours.some(isInside)) return 'This time is outside working hours.';
}
