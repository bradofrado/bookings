import { pgTable, varchar, text, integer, timestamp, boolean, time, date, jsonb, unique, uniqueIndex, check, index } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import type { ContactMethod, PreferredDate, PreferredLocation } from '../inquiries/schema';
import type { GallerySpotKey, PhotoSpotKey } from '../photos/spots';
import type { ServicePage } from '../services/pages';

// Booking Services Table
export const bookingServices = pgTable('booking_services', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  value: varchar('value', { length: 100 }).notNull().unique(),
  label: varchar('label', { length: 255 }).notNull(),
  description: text('description'),
  price: integer('price').notNull(), // Price in cents
  duration: integer('duration').notNull(), // Duration in minutes
  page: varchar('page', { length: 50 }).$type<ServicePage>(), // Where it is listed, from lib/services/pages.ts. Empty = contact form only
  requiresGallery: varchar('requires_gallery', { length: 100 }).$type<GallerySpotKey>(), // Public only while this gallery has a visible photo
  isActive: boolean('is_active').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  valueIdx: index('booking_services_value_idx').on(table.value),
}));

// Booking Locations Table
export const bookingLocations = pgTable('booking_locations', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  value: varchar('value', { length: 100 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  imageUrl: varchar('image_url', { length: 500 }),
  address: text('address'),
  isActive: boolean('is_active').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  valueIdx: index('booking_locations_value_idx').on(table.value),
}));

// Booking Availability Table
export const bookingAvailability = pgTable('booking_availability', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  dayOfWeek: integer('day_of_week').notNull(), // 0 = Sunday, 6 = Saturday
  startTime: time('start_time').notNull(),
  endTime: time('end_time').notNull(),
  effectiveFrom: date('effective_from'),
  effectiveUntil: date('effective_until'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  uniqueDayTime: unique('unique_day_time').on(table.dayOfWeek, table.effectiveFrom, table.effectiveUntil),
}));

// Booking Availability Exceptions Table
export const bookingAvailabilityExceptions = pgTable('booking_availability_exceptions', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  date: date('date').notNull(),
  type: varchar('type', { length: 50 }).notNull(), // 'blackout' or 'customHours'
  allDay: boolean('all_day').notNull().default(false),
  startTime: time('start_time'),
  endTime: time('end_time'),
  reason: text('reason'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  dateIdx: index('booking_availability_exceptions_date_idx').on(table.date),
}));

// Booking Requests Table
export const bookingRequests = pgTable('booking_requests', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 50 }),
  contactMethod: varchar('contact_method', { length: 20 }).$type<ContactMethod>(),
  serviceId: integer('service_id').references(() => bookingServices.id, { onDelete: 'restrict' }), // Empty = "Something else"
  locationId: integer('location_id').references(() => bookingLocations.id, { onDelete: 'restrict' }), // The final location
  requestedDate: date('requested_date'), // Only the old booking form fills these two
  requestedTime: time('requested_time'),
  preferredDates: jsonb('preferred_dates').$type<PreferredDate[]>(), // Up to three
  datesFlexible: boolean('dates_flexible').notNull().default(false), // The client has no dates in mind
  preferredLocations: jsonb('preferred_locations').$type<PreferredLocation[]>(), // Keeps the names, because a location can be renamed or deleted
  otherLocation: varchar('other_location', { length: 300 }), // The client's own idea
  instagramHandle: varchar('instagram_handle', { length: 100 }),
  referralSource: varchar('referral_source', { length: 300 }), // How they heard about Kylie
  scheduledDate: date('scheduled_date'), // The final date and time, set by the admin
  scheduledTime: time('scheduled_time'),
  ipHash: varchar('ip_hash', { length: 64 }), // Only for limiting requests. Never the address itself
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 'pending', 'confirmed', 'cancelled', 'completed'
  notes: text('notes'),
  customLocation: boolean('custom_location').notNull().default(false),
  confirmedAt: timestamp('confirmed_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  emailIdx: index('booking_requests_email_idx').on(table.email),
  dateTimeIdx: index('booking_requests_date_time_idx').on(table.requestedDate, table.requestedTime),
  confirmedTimeUnique: uniqueIndex('booking_requests_confirmed_time_unique')
    .on(table.scheduledDate, table.scheduledTime)
    .where(sql`${table.status} = 'confirmed'`),
}));

// Photos Table, one row for each image file
export const photos = pgTable('photos', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  url: varchar('url', { length: 500 }).notNull().unique(),
  pathname: varchar('pathname', { length: 500 }).notNull(), // Path in Vercel Blob, needed to delete the file
  alt: varchar('alt', { length: 300 }).notNull(), // Describes the photo
  width: integer('width').notNull(), // Pixels
  height: integer('height').notNull(), // Pixels
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  widthPositive: check('photos_width_positive', sql`${table.width} > 0`),
  heightPositive: check('photos_height_positive', sql`${table.height} > 0`),
}));

// Photo Placements Table, one row for each place that a photo appears
export const photoPlacements = pgTable('photo_placements', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  spot: varchar('spot', { length: 100 }).$type<PhotoSpotKey>().notNull(), // A key from lib/photos/spots.ts
  photoId: integer('photo_id').notNull().references(() => photos.id, { onDelete: 'restrict' }),
  displayOrder: integer('display_order').notNull().default(0),
  isVisible: boolean('is_visible').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  // photo_id comes first, so this also finds every spot that uses a photo.
  uniquePhotoSpot: unique('photo_placements_photo_spot_unique').on(table.photoId, table.spot),
  spotOrderIdx: index('photo_placements_spot_order_idx').on(table.spot, table.displayOrder),
}));

// Relations
export const bookingServicesRelations = relations(bookingServices, ({ many }) => ({
  bookingRequests: many(bookingRequests),
}));

export const bookingLocationsRelations = relations(bookingLocations, ({ many }) => ({
  bookingRequests: many(bookingRequests),
}));

export const bookingRequestsRelations = relations(bookingRequests, ({ one }) => ({
  service: one(bookingServices, {
    fields: [bookingRequests.serviceId],
    references: [bookingServices.id],
  }),
  location: one(bookingLocations, {
    fields: [bookingRequests.locationId],
    references: [bookingLocations.id],
  }),
}));

export const photosRelations = relations(photos, ({ many }) => ({
  placements: many(photoPlacements),
}));

export const photoPlacementsRelations = relations(photoPlacements, ({ one }) => ({
  photo: one(photos, {
    fields: [photoPlacements.photoId],
    references: [photos.id],
  }),
}));
