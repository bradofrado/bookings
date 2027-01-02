import { formatShortDateText, formatTimeText } from '../dates';
import { timeOfDayLabels } from '../inquiries/schema';
import type { BookingRequestWithDetails } from '../types/booking.types';

/** The service is empty when the client chose "Something else". */
export function getServiceLabel({ service }: BookingRequestWithDetails): string {
  return service?.label ?? 'Something else';
}

/** The final time. A request that is pending has none. */
export function getSession({ scheduledDate, scheduledTime }: BookingRequestWithDetails) {
  return scheduledDate && scheduledTime ? { date: scheduledDate, time: scheduledTime } : undefined;
}

/** Where the session takes place, or undefined while that is not decided. */
export function getFinalLocation(
  booking: BookingRequestWithDetails
): { name: string; address?: string | null } | undefined {
  if (booking.location) return booking.location;
  // Until a time is set, this is only the client's own idea.
  if (getSession(booking) && booking.otherLocation) return { name: booking.otherLocation };
  if (booking.customLocation) return { name: 'Custom location (see message)' };
}

/** The date for the list: the final one, or else what the client would like. */
export function getMainDate(booking: BookingRequestWithDetails): { date: string; detail?: string } {
  const session = getSession(booking);
  if (session) {
    return { date: formatShortDateText(session.date), detail: formatTimeText(session.time) };
  }
  const [preferred] = booking.preferredDates ?? [];
  if (preferred) {
    return {
      date: formatShortDateText(preferred.date),
      detail: `Preferred, ${timeOfDayLabels[preferred.timeOfDay]}`,
    };
  }
  if (booking.requestedDate) {
    const time = booking.requestedTime && formatTimeText(booking.requestedTime);
    return {
      date: formatShortDateText(booking.requestedDate),
      detail: ['Requested', time].filter(Boolean).join(', '),
    };
  }
  return { date: booking.datesFlexible ? 'Flexible' : 'Not set' };
}

/** What the form to confirm or reschedule starts with. */
export function getFirstSession(
  booking: BookingRequestWithDetails,
  /** The locations that the form offers. */
  locationIds: number[]
) {
  const { serviceId } = booking;
  const session = getSession(booking);
  const location = (id: number | null, name = '') =>
    id !== null && locationIds.includes(id)
      ? { locationId: id, otherLocation: '' }
      : { locationId: null, otherLocation: name };

  if (session) {
    return {
      serviceId,
      date: session.date,
      time: session.time.slice(0, 5),
      ...location(booking.locationId, booking.otherLocation ?? ''),
    };
  }

  const preferred = booking.preferredLocations?.[0];
  return {
    serviceId,
    date: booking.preferredDates?.[0]?.date ?? booking.requestedDate ?? '',
    time: booking.requestedTime?.slice(0, 5) ?? '',
    ...(preferred
      ? location(preferred.id, preferred.name)
      : location(booking.locationId, booking.otherLocation ?? '')),
  };
}
