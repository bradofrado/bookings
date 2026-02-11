import { pgTable, varchar, text, integer, timestamp, boolean, time, date, unique, check, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Booking Services Table
export const bookingServices = pgTable('booking_services', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  value: varchar('value', { length: 100 }).notNull().unique(),
  label: varchar('label', { length: 255 }).notNull(),
  description: text('description'),
  price: integer('price').notNull(), // Price in cents
  duration: integer('duration').notNull(), // Duration in minutes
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
  phone: varchar('phone', { length: 50 }).notNull(),
  serviceId: integer('service_id').notNull().references(() => bookingServices.id, { onDelete: 'restrict' }),
  locationId: integer('location_id').references(() => bookingLocations.id, { onDelete: 'restrict' }),
  requestedDate: date('requested_date').notNull(),
  requestedTime: time('requested_time').notNull(),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 'pending', 'confirmed', 'cancelled', 'completed'
  notes: text('notes'),
  customLocation: boolean('custom_location').notNull().default(false),
  confirmedAt: timestamp('confirmed_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  emailIdx: index('booking_requests_email_idx').on(table.email),
  dateTimeIdx: index('booking_requests_date_time_idx').on(table.requestedDate, table.requestedTime),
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
