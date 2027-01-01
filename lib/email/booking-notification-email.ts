const address = process.env.BOOKING_NOTIFICATION_EMAIL?.trim();

if (!address) {
  throw new Error('BOOKING_NOTIFICATION_EMAIL is not set');
}

/** Where the site sends news of booking requests, and email that people send to it. */
export const BOOKING_NOTIFICATION_EMAIL: string = address;
