# PostgreSQL Database with Drizzle ORM

This project uses PostgreSQL with Drizzle ORM to persist booking requests and manage services, locations, and availability.

## Database Schema

### Tables

1. **booking_services** - Photography service packages
   - Fields: id, value, label, description, price (cents), duration (minutes), page, requiresGallery, isActive, displayOrder, timestamps
   - 6 services seeded (brand-shoot, extended-family, medium-family, small-family, couple, individual)
   - `page` is a key from `lib/services/pages.ts`. A service with no page is listed only on the contact form
   - `requiresGallery` is a gallery key from `lib/photos/spots.ts`. The service is public only while that gallery has a visible photo
   - Public pages read them with `lib/services/queries.ts`

2. **booking_locations** - Photography shoot locations
   - Fields: id, value, name, imageUrl, address, isActive, displayOrder, timestamps
   - 8 locations seeded (temples, studio, outdoor locations)

3. **booking_availability** - Regular weekly availability
   - Fields: id, dayOfWeek, startTime, endTime, effectiveFrom, effectiveUntil, isActive, timestamps
   - Configured for Monday-Saturday with morning (7-8 AM) and evening (5-6 PM) slots

4. **booking_availability_exceptions** - Date-specific exceptions
   - Fields: id, date, type, allDay, startTime, endTime, reason, timestamps
   - 16 exceptions seeded for February 2026 blocked slots

5. **booking_requests** - Customer booking submissions
   - Fields: id, name, email, phone, serviceId (FK), locationId (FK), requestedDate, requestedTime, status, notes, confirmedAt, contactMethod, preferredDates, datesFlexible, preferredLocations, otherLocation, instagramHandle, referralSource, scheduledDate, scheduledTime, ipHash, timestamps
   - An empty serviceId means "Something else". requestedDate and requestedTime come from the old booking form only
   - Two confirmed rows cannot have the same scheduledDate and scheduledTime
   - Foreign keys to services and locations with RESTRICT delete
   - Status values: pending, confirmed, cancelled, completed

6. **photos** - Image files for the public site, stored in Vercel Blob
   - Fields: id, url, pathname, alt, width, height, timestamps

7. **photo_placements** - Where each photo appears
   - Fields: id, spot, photoId (FK), displayOrder, isVisible, timestamps
   - `spot` is a key from `lib/photos/spots.ts`
   - A photo appears at most once in each spot, and cannot be deleted while it is placed (RESTRICT delete)
   - Read them with `lib/photos/queries.ts`

## Setup

### Prerequisites

- PostgreSQL database (local or Supabase)
- Node.js 18+
- pnpm package manager

### Installation

1. Install dependencies:
```bash
pnpm install
```

2. Configure environment variables in `.env.local`:
```
POSTGRES_URL=postgres://user:password@host:port/database
RESEND_API_KEY=your_resend_api_key
```

3. Generate and run migrations:
```bash
pnpm db:generate   # Generate migration from schema
pnpm db:migrate    # Apply migration to database
```

4. Seed initial data:
```bash
pnpm db:seed
```

## Available Scripts

- `pnpm db:generate` - Generate migration from schema changes
- `pnpm db:migrate` - Apply migrations to database
- `pnpm db:seed` - Seed database with initial data
- `pnpm db:studio` - Open Drizzle Studio for database management

## Architecture

### Server Actions (`lib/actions/booking.actions.ts`)

- `getActiveServices()` - Fetch active services for form
- `getActiveLocations()` - Fetch active locations for form
- `createBookingRequest(formData)` - Submit booking with validation and emails
- `formatPrice(cents)` - Helper to format prices from cents

### Database Connection (`lib/db/index.ts`)

- Configured for Supabase pooler compatibility
- Connection pool: max 10, idle timeout 20s
- Prepared statements disabled for pooler

### Email Integration

- Customer confirmation email with booking details
- Admin notification email with customer and booking info
- Uses Resend API configured in `lib/email/send-email.ts`

## Form Integration

The `BookingForm` component:
1. Loads services and locations from database on mount
2. Displays dynamic service cards with pricing from database
3. Displays location cards with images from database
4. Submits booking via Server Action
5. Sends confirmation emails automatically
6. Shows loading states and error messages

## Data Flow

```
User fills form
  → Form validates inputs
  → Server Action receives data
  → Validates service/location against database
  → Inserts booking_request record
  → Sends customer confirmation email
  → Sends admin notification email
  → Returns success/error to form
```

## Database Management

### View Database

```bash
pnpm db:studio
# Opens Drizzle Studio at https://local.drizzle.studio
```

### Add Services/Locations

Use Drizzle Studio or insert directly:

```typescript
import { db } from './lib/db';
import { bookingServices } from './lib/db/schema';

await db.insert(bookingServices).values({
  value: 'new-service',
  label: 'New Service',
  price: 25000, // $250 in cents
  duration: 90,
  displayOrder: 7,
});
```

### Update Booking Status

```typescript
import { db } from './lib/db';
import { bookingRequests } from './lib/db/schema';
import { eq } from 'drizzle-orm';

await db.update(bookingRequests)
  .set({ status: 'confirmed', confirmedAt: new Date() })
  .where(eq(bookingRequests.id, bookingId));
```

## Email Configuration

Update email settings in:
- `lib/email/send-email.ts` - From address (currently: Arden Studio <noreply@ardenstudio.com>)
- `lib/actions/booking.actions.ts` - Admin email recipient (currently: admin@ardenstudio.com)

**Important**: Verify your sending domain with Resend before production use.

## Future Enhancements

The database structure supports these features without schema changes:

1. **Smart Availability Checking**
   - Check bookingAvailability by day of week
   - Check bookingAvailabilityExceptions by date
   - Prevent double-bookings

2. **Admin Dashboard**
   - View/manage all bookings
   - Update booking status
   - Manage services and locations
   - Configure availability

3. **Customer Portal**
   - View booking history
   - Cancel/reschedule bookings

4. **Calendar Integration**
   - Sync to Google Calendar
   - Send calendar invites

5. **Payment Integration**
   - Collect deposits
   - Process payments
   - Issue refunds

## Troubleshooting

### Migration fails
- Ensure POSTGRES_URL is set correctly
- Check database connection
- Verify database user has CREATE TABLE permissions

### Emails not sending
- Verify RESEND_API_KEY is set
- Check domain is verified in Resend
- Review Resend dashboard for delivery logs

### Form not loading services/locations
- Check browser console for errors
- Verify database connection
- Ensure services/locations were seeded
- Check that isActive=true for items

### Images not displaying
- Verify image files exist at specified paths
- Check imageUrl values in database
- Ensure images are in /assets/images/locations/

## File Structure

```
lib/
├── db/
│   ├── index.ts          # Database connection
│   ├── schema.ts         # Drizzle schema (7 tables)
│   ├── migrate.ts        # Migration runner
│   └── seed.ts           # Seed script
├── actions/
│   └── booking.actions.ts  # Server Actions
├── types/
│   └── booking.types.ts    # TypeScript types
└── email/
    └── send-email.ts       # Resend integration

drizzle.config.ts           # Drizzle Kit config
drizzle/
└── migrations/             # Migration files
    └── 0000_complete_black_knight.sql
```

## Tech Stack

- **ORM**: Drizzle v0.45.1
- **Database**: PostgreSQL (via Supabase)
- **Client**: postgres.js v3.4.8
- **Email**: Resend v6.9.1
- **Framework**: Next.js 16.1.6 (App Router)
- **TypeScript**: 5.7.3
