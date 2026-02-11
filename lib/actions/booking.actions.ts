'use server';

import { db } from '../db';
import {
  bookingServices,
  bookingLocations,
  bookingRequests,
  bookingAvailability,
  bookingAvailabilityExceptions,
} from '../db/schema';
import { eq, and, lte, gte, or, isNull } from 'drizzle-orm';
import { sendEmail } from '../email/send-email';
import { format } from 'date-fns';
import { formatPrice } from '../utils';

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
  | { success: true; data: typeof bookingServices.$inferSelect[] }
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
  | { success: true; data: typeof bookingLocations.$inferSelect[] }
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
    const customerEmailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f9f9f9; }
            .booking-details { background-color: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #4F46E5; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Booking Request Received</h1>
            </div>
            <div class="content">
              <p>Hi ${formData.name},</p>
              <p>Thank you for your booking request! We've received your information and will get back to you shortly.</p>

              <div class="booking-details">
                <h3>Booking Details</h3>
                <div class="detail-row">
                  <span class="label">Booking ID:</span> #${booking.id}
                </div>
                <div class="detail-row">
                  <span class="label">Service:</span> ${service.label}
                </div>
                <div class="detail-row">
                  <span class="label">Price:</span> ${formatPrice(
                    service.price
                  )}
                </div>
                <div class="detail-row">
                  <span class="label">Duration:</span> ${
                    service.duration
                  } minutes
                </div>
                <div class="detail-row">
                  <span class="label">Location:</span> ${
                    formData.customLocation
                      ? 'Custom Location (see notes)'
                      : location?.name || 'N/A'
                  }
                </div>
                <div class="detail-row">
                  <span class="label">Date:</span> ${format(
                    formData.date,
                    'MMMM d, yyyy'
                  )}
                </div>
                <div class="detail-row">
                  <span class="label">Time:</span> ${formData.time}
                </div>
                ${
                  formData.notes
                    ? `
                <div class="detail-row">
                  <span class="label">Notes:</span> ${formData.notes}
                </div>
                `
                    : ''
                }
              </div>

              <p>We'll review your request and send you a confirmation email within 24 hours.</p>
              <p>If you have any questions, feel free to reply to this email.</p>
            </div>
            <div class="footer">
              <p>Meadow & Co</p>
              <p>This is an automated confirmation email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await sendEmail({
      to: formData.email,
      subject: `Booking Request Confirmation - #${booking.id}`,
      html: customerEmailHtml,
    });

    // Send admin notification email
    const adminEmailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #10B981; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background-color: #f9f9f9; }
            .booking-details { background-color: white; padding: 15px; margin: 15px 0; border-radius: 5px; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #10B981; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>New Booking Request</h1>
            </div>
            <div class="content">
              <p>A new booking request has been submitted.</p>

              <div class="booking-details">
                <h3>Customer Information</h3>
                <div class="detail-row">
                  <span class="label">Name:</span> ${formData.name}
                </div>
                <div class="detail-row">
                  <span class="label">Email:</span> ${formData.email}
                </div>
                <div class="detail-row">
                  <span class="label">Phone:</span> ${formData.phone}
                </div>
              </div>

              <div class="booking-details">
                <h3>Booking Details</h3>
                <div class="detail-row">
                  <span class="label">Booking ID:</span> #${booking.id}
                </div>
                <div class="detail-row">
                  <span class="label">Service:</span> ${service.label}
                </div>
                <div class="detail-row">
                  <span class="label">Price:</span> ${formatPrice(
                    service.price
                  )}
                </div>
                <div class="detail-row">
                  <span class="label">Duration:</span> ${
                    service.duration
                  } minutes
                </div>
                <div class="detail-row">
                  <span class="label">Location:</span> ${
                    formData.customLocation
                      ? 'Custom Location (see notes)'
                      : location?.name || 'N/A'
                  }
                </div>
                ${
                  !formData.customLocation && location?.address
                    ? `
                <div class="detail-row">
                  <span class="label">Address:</span> ${location.address}
                </div>
                `
                    : ''
                }
                <div class="detail-row">
                  <span class="label">Date:</span> ${format(
                    formData.date,
                    'MMMM d, yyyy'
                  )}
                </div>
                <div class="detail-row">
                  <span class="label">Time:</span> ${formData.time}
                </div>
                ${
                  formData.notes
                    ? `
                <div class="detail-row">
                  <span class="label">Notes:</span> ${formData.notes}
                </div>
                `
                    : ''
                }
              </div>

              <p><strong>Action Required:</strong> Review and confirm this booking request.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await sendEmail({
      to: 'kyliesowjones@gmail.com', // Replace with actual admin email
      subject: `New Booking Request - #${booking.id}`,
      html: adminEmailHtml,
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

// Get available time slots for a given date
export async function getAvailableSlots(date: Date): Promise<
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
    const dateStr = format(date, 'yyyy-MM-dd');

    // Get day of week (0 = Sunday, 6 = Saturday)
    const dayOfWeek = date.getDay();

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
    if (customHoursException && customHoursException.startTime && customHoursException.endTime) {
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

    // Get all confirmed or pending bookings for this date
    const existingBookings = await db
      .select({
        requestedTime: bookingRequests.requestedTime,
      })
      .from(bookingRequests)
      .where(
        and(
          eq(bookingRequests.requestedDate, dateStr),
          or(
            eq(bookingRequests.status, 'confirmed'),
            eq(bookingRequests.status, 'pending')
          )
        )
      );

    // Convert booked times to "9:00 AM" format
    const bookedTimes = existingBookings.map((booking) =>
      formatTimeSlot(booking.requestedTime)
    );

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
