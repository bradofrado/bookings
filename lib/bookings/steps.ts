import type { BookingRequest } from '../types/booking.types';

export const bookingStatuses = ['pending', 'confirmed', 'cancelled', 'completed'] as const;
export type BookingStatus = (typeof bookingStatuses)[number];

/** What the admin can do with a booking. */
export type BookingStep = 'confirm' | 'reschedule' | 'complete' | 'cancel' | 'reopen';

/** The steps that are possible now, for the buttons and for the server. */
export function getBookingSteps({
  status,
  scheduledDate,
}: Pick<BookingRequest, 'status' | 'scheduledDate'>): BookingStep[] {
  switch (status) {
    case 'pending':
      return ['confirm', 'cancel'];
    case 'confirmed':
      // Bookings could once be confirmed without a time. Those still need one.
      return [scheduledDate ? 'reschedule' : 'confirm', 'complete', 'cancel', 'reopen'];
    case 'cancelled':
    case 'completed':
      return ['reopen'];
    default:
      return [];
  }
}
