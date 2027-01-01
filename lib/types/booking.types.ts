import { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import {
  bookingServices,
  bookingLocations,
  bookingAvailability,
  bookingAvailabilityExceptions,
  bookingRequests,
} from '../db/schema';

// Select types (for reading from database)
export type BookingService = InferSelectModel<typeof bookingServices>;
export type BookingLocation = InferSelectModel<typeof bookingLocations>;
export type BookingAvailability = InferSelectModel<typeof bookingAvailability>;
export type BookingAvailabilityException = InferSelectModel<typeof bookingAvailabilityExceptions>;
export type BookingRequest = InferSelectModel<typeof bookingRequests>;

// Insert types (for inserting into database)
export type InsertBookingService = InferInsertModel<typeof bookingServices>;
export type InsertBookingLocation = InferInsertModel<typeof bookingLocations>;
export type InsertBookingAvailability = InferInsertModel<typeof bookingAvailability>;
export type InsertBookingAvailabilityException = InferInsertModel<typeof bookingAvailabilityExceptions>;
export type InsertBookingRequest = InferInsertModel<typeof bookingRequests>;

// Extended types with relations
export type BookingRequestWithDetails = BookingRequest & {
  /** Null means "Something else". */
  service: BookingService | null;
  location: BookingLocation | null;
};
