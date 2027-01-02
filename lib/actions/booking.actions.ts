'use server';

import { db } from '../db';
import {
  bookingServices,
  bookingLocations,
  bookingRequests,
  bookingAvailability,
  bookingAvailabilityExceptions,
} from '../db/schema';
import { eq, and, lte, gte, or, isNull, sql } from 'drizzle-orm';
import { sendEmail } from '../email/send-email';
import { format } from 'date-fns';
import { BOOKING_NOTIFICATION_EMAIL } from '../email/booking-notification-email';
import { getDayOfWeek } from '../dates';
import { formatPrice } from '../utils';
import { BookingConfirmationEmail } from '@/components/email/booking-confirmation-email';
import { AdminBookingNotificationEmail } from '@/components/email/admin-booking-notification-email';

// Helper: Convert "9:00 AM" to "09:00:00"
function parseTimeSlot(timeStr: string): string {
  const time = new Date(`2000-01-01 ${timeStr}`);
  const hours = time.getHours().toString().padStart(2, '0');
  const minutes = time.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}:00`;
}

// Helper: Convert "09:00:00" to "9:00 AM"
function formatTimeSlot(time24: string): string {
  const [hours, minutes] = time24.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

// Helper: Generate hourly time slots between start and end times
function generateTimeSlots(
  startTime: string,
  endTime: string,
  intervalMinutes: number = 60
): string[] {
  const slots: string[] = [];
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  let currentMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  while (currentMinutes < endMinutes) {
    const hours = Math.floor(currentMinutes / 60);
    const minutes = currentMinutes % 60;
    const time24 = `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:00`;
    slots.push(formatTimeSlot(time24));
    currentMinutes += intervalMinutes;
  }

  return slots;
}

// Get active services for form dropdown
export async function getActiveServices(): Promise<
  | { success: true; data: (typeof bookingServices.$inferSelect)[] }
  | { success: false; error: string }
> {
  try {
    const services = await db
      .select()
      .from(bookingServices)
      .where(eq(bookingServices.isActive, true))
      .orderBy(bookingServices.displayOrder);

    return { success: true, data: services };
  } catch (error) {
    console.error('Failed to fetch services:', error);
    return { success: false, error: 'Failed to load services' };
  }
}

// Get active locations for form selection
export async function getActiveLocations(): Promise<
  | { success: true; data: (typeof bookingLocations.$inferSelect)[] }
  | { success: false; error: string }
> {
  try {
    const locations = await db
      .select()
      .from(bookingLocations)
      .where(eq(bookingLocations.isActive, true))
      .orderBy(bookingLocations.displayOrder);

    return { success: true, data: locations };
  } catch (error) {
    console.error('Failed to fetch locations:', error);
    return { success: false, error: 'Failed to load locations' };
  }
}

// Create booking request
export async function createBookingRequest(formData: {
  name: string;
  email: string;
  phone: string;
  service: string;
  location: string;
  date: Date;
  time: string;
  notes?: string;
  customLocation?: boolean;
}) {
  try {
    // Validate service
    const service = await db.query.bookingServices.findFirst({
      where: eq(bookingServices.value, formData.service),
    });

    if (!service) {
      return { success: false, error: 'Invalid service selected' };
    }

    // Validate location (only if not custom location)
    let location = null;
    if (!formData.customLocation) {
      location = await db.query.bookingLocations.findFirst({
        where: eq(bookingLocations.value, formData.location),
      });

      if (!location) {
        return { success: false, error: 'Invalid location selected' };
      }
    }

    // Parse time
    const requestedTime = parseTimeSlot(formData.time);

    // Format date for database (YYYY-MM-DD)
    const requestedDate = format(formData.date, 'yyyy-MM-dd');

    // Insert booking request
    const [booking] = await db
      .insert(bookingRequests)
      .values({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        serviceId: service.id,
        locationId: location?.id || null,
        requestedDate,
        requestedTime,
        notes: formData.notes || null,
        customLocation: formData.customLocation || false,
        status: 'pending',
      })
      .returning();

    // Send customer confirmation email
    await sendEmail({
      to: formData.email,
      subject: 'Booking Request Confirmation',
      react: BookingConfirmationEmail({
        customerName: formData.name,
        serviceName: service.label,
        servicePrice: formatPrice(service.price),
        serviceDuration: service.duration,
        locationName: formData.customLocation
          ? 'Custom Location (see notes)'
          : location?.name || 'N/A',
        locationAddress: location?.address || undefined,
        bookingDate: format(formData.date, 'MMMM d, yyyy'),
        bookingTime: formData.time,
        notes: formData.notes,
      }),
    });

    // Send admin notification email
    await sendEmail({
      to: BOOKING_NOTIFICATION_EMAIL,
      subject: `New Booking Request - #${booking.id}`,
      react: AdminBookingNotificationEmail({
        bookingId: booking.id,
        customerName: formData.name,
        customerEmail: formData.email,
        customerPhone: formData.phone,
        serviceName: service.label,
        servicePrice: formatPrice(service.price),
        serviceDuration: service.duration,
        locationName: formData.customLocation
          ? 'Custom Location (see notes)'
          : location?.name || 'N/A',
        locationAddress:
          !formData.customLocation && location?.address
            ? location.address
            : undefined,
        bookingDate: format(formData.date, 'MMMM d, yyyy'),
        bookingTime: formData.time,
        notes: formData.notes,
      }),
    });

    return { success: true, data: { id: booking.id } };
  } catch (error) {
    console.error('Failed to create booking:', error);
    return {
      success: false,
      error: 'Failed to submit booking request. Please try again.',
    };
  }
}

/**
 * Get available time slots for a given date.
 *
 * Send the date as `YYYY-MM-DD` text. Only the old booking form still sends a
 * `Date`, which is read in the time zone of the server.
 */
export async function getAvailableSlots(date: Date | string): Promise<
  | {
      success: true;
      data: {
        slots: Array<{ startTime: string; endTime: string }>;
        isBlackedOut: boolean;
      };
    }
  | { success: false; error: string }
> {
  try {
    // Format date for database query (YYYY-MM-DD)
    const dateStr = typeof date === 'string' ? date : format(date, 'yyyy-MM-dd');

    // Get day of week (0 = Sunday, 6 = Saturday)
    const dayOfWeek = getDayOfWeek(dateStr);

    // Check for exceptions on this specific date
    const exceptions = await db
      .select()
      .from(bookingAvailabilityExceptions)
      .where(eq(bookingAvailabilityExceptions.date, dateStr));

    // Check if the day is completely blacked out
    const blackoutException = exceptions.find(
      (ex) => ex.type === 'blackout' && ex.allDay
    );

    if (blackoutException) {
      return {
        success: true,
        data: {
          slots: [],
          isBlackedOut: true,
        },
      };
    }

    // Check for custom hours exception
    const customHoursException = exceptions.find(
      (ex) => ex.type === 'customHours'
    );

    // If there are custom hours, use those instead of regular availability
    if (
      customHoursException &&
      customHoursException.startTime &&
      customHoursException.endTime
    ) {
      return {
        success: true,
        data: {
          slots: [
            {
              startTime: customHoursException.startTime,
              endTime: customHoursException.endTime,
            },
          ],
          isBlackedOut: false,
        },
      };
    }

    // Get regular availability for this day of week
    const regularAvailability = await db
      .select()
      .from(bookingAvailability)
      .where(
        and(
          eq(bookingAvailability.dayOfWeek, dayOfWeek),
          eq(bookingAvailability.isActive, true),
          // Check if date is within effective date range
          or(
            isNull(bookingAvailability.effectiveFrom),
            lte(bookingAvailability.effectiveFrom, dateStr)
          ),
          or(
            isNull(bookingAvailability.effectiveUntil),
            gte(bookingAvailability.effectiveUntil, dateStr)
          )
        )
      );

    // Filter out any time slots that have partial blackouts
    const partialBlackouts = exceptions.filter(
      (ex) => ex.type === 'blackout' && !ex.allDay && ex.startTime && ex.endTime
    );

    let availableSlots = regularAvailability.map((slot) => ({
      startTime: slot.startTime,
      endTime: slot.endTime,
    }));

    // Remove slots that overlap with partial blackouts
    if (partialBlackouts.length > 0) {
      availableSlots = availableSlots.filter((slot) => {
        return !partialBlackouts.some((blackout) => {
          // Check if slot overlaps with blackout
          // A slot overlaps if it starts before blackout ends AND ends after blackout starts
          return (
            slot.startTime < blackout.endTime! &&
            slot.endTime > blackout.startTime!
          );
        });
      });
    }

    return {
      success: true,
      data: {
        slots: availableSlots,
        isBlackedOut: false,
      },
    };
  } catch (error) {
    console.error('Failed to fetch available slots:', error);
    return {
      success: false,
      error: 'Failed to load available time slots',
    };
  }
}

// Get formatted time slots for display in the UI
export async function getFormattedTimeSlots(
  date: Date,
  intervalMinutes: number = 60
): Promise<
  | {
      success: true;
      data: {
        timeSlots: string[];
        isBlackedOut: boolean;
        message?: string;
      };
    }
  | { success: false; error: string }
> {
  try {
    const result = await getAvailableSlots(date);

    if (!result.success) {
      return result;
    }

    if (result.data.isBlackedOut) {
      return {
        success: true,
        data: {
          timeSlots: [],
          isBlackedOut: true,
          message: 'This date is not available for bookings.',
        },
      };
    }

    // Generate individual time slots from the availability ranges
    const allTimeSlots: string[] = [];

    for (const slot of result.data.slots) {
      const slotsForRange = generateTimeSlots(
        slot.startTime,
        slot.endTime,
        intervalMinutes
      );
      allTimeSlots.push(...slotsForRange);
    }

    // Remove duplicates and sort
    const uniqueSlots = Array.from(new Set(allTimeSlots)).sort((a, b) => {
      const timeA = new Date(`2000-01-01 ${a}`);
      const timeB = new Date(`2000-01-01 ${b}`);
      return timeA.getTime() - timeB.getTime();
    });

    return {
      success: true,
      data: {
        timeSlots: uniqueSlots,
        isBlackedOut: false,
        message:
          uniqueSlots.length === 0
            ? 'No available time slots for this date.'
            : undefined,
      },
    };
  } catch (error) {
    console.error('Failed to generate formatted time slots:', error);
    return {
      success: false,
      error: 'Failed to load time slots',
    };
  }
}

// Get available time slots excluding already booked times
export async function getAvailableTimeSlotsForBooking(
  date: Date,
  intervalMinutes: number = 60
): Promise<
  | {
      success: true;
      data: {
        timeSlots: string[];
        isBlackedOut: boolean;
        message?: string;
      };
    }
  | { success: false; error: string }
> {
  try {
    // Get all formatted time slots for the date
    const slotsResult = await getFormattedTimeSlots(date, intervalMinutes);

    if (!slotsResult.success) {
      return slotsResult;
    }

    if (slotsResult.data.isBlackedOut) {
      return slotsResult;
    }

    // Format date for database query (YYYY-MM-DD)
    const dateStr = format(date, 'yyyy-MM-dd');

    // A confirmed session takes its final time. Only bookings that were
    // confirmed before a time could be set have just the requested one.
    const finalDate = sql`coalesce(${bookingRequests.scheduledDate}, ${bookingRequests.requestedDate})`;
    const existingBookings = await db
      .select({
        status: bookingRequests.status,
        requestedTime: bookingRequests.requestedTime,
        scheduledTime: bookingRequests.scheduledTime,
      })
      .from(bookingRequests)
      .where(
        or(
          and(eq(bookingRequests.status, 'pending'), eq(bookingRequests.requestedDate, dateStr)),
          and(eq(bookingRequests.status, 'confirmed'), eq(finalDate, dateStr))
        )
      );

    // Convert booked times to "9:00 AM" format
    const bookedTimes = existingBookings.flatMap(({ status, requestedTime, scheduledTime }) => {
      const time = status === 'confirmed' ? (scheduledTime ?? requestedTime) : requestedTime;
      return time ? [formatTimeSlot(time)] : [];
    });

    // Filter out booked times
    const availableSlots = slotsResult.data.timeSlots.filter(
      (slot) => !bookedTimes.includes(slot)
    );

    return {
      success: true,
      data: {
        timeSlots: availableSlots,
        isBlackedOut: false,
        message:
          availableSlots.length === 0
            ? 'All time slots are booked for this date.'
            : undefined,
      },
    };
  } catch (error) {
    console.error('Failed to get available time slots for booking:', error);
    return {
      success: false,
      error: 'Failed to load available time slots',
    };
  }
}
