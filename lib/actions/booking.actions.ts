'use server';

import { db } from '../db';
import {
  bookingServices,
  bookingLocations,
  bookingRequests,
} from '../db/schema';
import { eq } from 'drizzle-orm';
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
}) {
  try {
    // Validate service
    const service = await db.query.bookingServices.findFirst({
      where: eq(bookingServices.value, formData.service),
    });

    if (!service) {
      return { success: false, error: 'Invalid service selected' };
    }

    // Validate location
    const location = await db.query.bookingLocations.findFirst({
      where: eq(bookingLocations.value, formData.location),
    });

    if (!location) {
      return { success: false, error: 'Invalid location selected' };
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
        locationId: location.id,
        requestedDate,
        requestedTime,
        notes: formData.notes || null,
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
                  <span class="label">Location:</span> ${location.name}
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
                  <span class="label">Location:</span> ${location.name}
                </div>
                <div class="detail-row">
                  <span class="label">Address:</span> ${
                    location.address || 'N/A'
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
