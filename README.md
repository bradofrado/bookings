# Bookings

The website of Meadow & Co Photography ([comeadow.com](https://www.comeadow.com)): the public pages with a contact form, and an admin area at `/ops`. Built with Next.js, Postgres (Drizzle), Supabase sign-in, Resend email and Vercel Blob.

## Set up

You need Node.js 24 (22.12 or a later 22 also works), pnpm 9.15.0 and Docker.

```sh
pnpm install
cp .env.example .env.local   # then fill it in, see below
pnpm compose                 # start Postgres in Docker
pnpm db:migrate              # create the tables
pnpm db:seed                 # add services, locations and availability
pnpm dev                     # http://localhost:3000
```

Seed only once: a second run fails because the services already exist.

`pnpm compose` uses port 5432. If another Postgres already has that port, stop it first.

## Environment variables

Set these in `.env.local`, which git ignores. The app needs every one except `NEXT_PUBLIC_SITE_URL` and `BLOB_READ_WRITE_TOKEN` to start and build. A made-up value is enough for a service you are not using.

| Variable | What it is for |
| --- | --- |
| `POSTGRES_URL` | The database. With `pnpm compose`: `postgres://postgres:password@localhost:5432/app` |
| `NEXT_PUBLIC_SITE_URL` | Address of this site, such as `https://www.comeadow.com`. Google sign-in returns to it. Leave it empty locally |
| `NEXT_PUBLIC_SUPABASE_URL` | Address of the Supabase project that handles sign-in, such as `https://<project>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase key that the browser uses |
| `SUPABASE_SECRET_KEY` | Supabase key that the server uses. Keep it secret |
| `RESEND_API_KEY` | Sends email through Resend. With a real key, submitting the booking form sends real email |
| `RESEND_WEBHOOK_SECRET` | Checks that calls to `/api/events` come from Resend |
| `BOOKING_NOTIFICATION_EMAIL` | Who is told about new booking requests, and gets the email that people send to the site's addresses. Use a mailbox outside `comeadow.com`, or that email could be forwarded in a loop |
| `BLOB_READ_WRITE_TOKEN` | Uploads photos to Vercel Blob. Only uploads need it |

Without `NEXT_PUBLIC_SITE_URL`, the app uses `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets itself, and then `http://localhost:3000`. Supabase must allow `<site address>/auth/callback` as a redirect address.

## Admins

Only admins can open `/ops`. The role is `app_metadata.role` on the Supabase account, which users cannot change themselves. A role in `user_metadata` counts for nothing, because users can edit that.

```sh
pnpm user:set-admin --list                       # accounts that claim to be an admin
pnpm user:set-admin someone@example.com          # make an account an admin
pnpm user:set-admin someone@example.com --remove # take the role away
```

The script changes the Supabase project that `.env.local` points to. It names the project and the account, and asks before it changes anything. The person must then sign out and in again.

In code, every server action and route for admins calls `requireAdmin()` from `lib/auth/admin.ts` first.

## Menu and contact details

`lib/site.ts` holds the menu, the address of every Book button, the email, the phone number and the social links. The header, the mobile menu and the footer all read it. When you add a page, set its menu entry to `live: true` in the same change.

## Words on the pages

The longer texts are in `content`, one file for each page. `content/home.ts` holds those of the home page. `content/services.ts` holds those of `/couples`, `/families` and `/portraits`.

`content/testimonials.ts` lists client reviews and the pages each one suits. Only add real reviews that the client agreed to have quoted.

## Old links

The site used to be one page. `components/old-links.tsx` sends links to its parts, such as `/#booking`, to the pages that replaced them. It runs in the browser, because the part after `#` never reaches the server.

## Session pages

`/couples`, `/families` and `/portraits` share `components/site/session-page.tsx`. Their sessions, lengths and prices come from the services in `/ops`, and a gallery without visible photos is left out. To add a fourth page, add its key to `lib/services/pages.ts` and `lib/services/queries.ts`, its gallery to `lib/photos/spots.ts`, its words to `content/services.ts`, its menu entry to `lib/site.ts`, and a `page.tsx` like the others.

## Page sections

The shared sections of the public pages are in `components/site`. With `pnpm dev` running, <http://localhost:3000/dev/sections> shows them all with sample content. It is a 404 in production.

## Site photos

The files are in Vercel Blob. The `photos` table records them, and `photo_placements` records where each one appears. `lib/photos/spots.ts` lists the places.

Admins change them in the Photos tab of `/ops`.

The browser uploads an original to `uploads/` through `/api/upload`. Then `createPhoto` in `lib/actions/photo.actions.ts` resizes it, removes the camera data, saves the result in `images/site/` and deletes the original. An original that is uploaded but never saved is deleted by `discardUpload`. If the admin closes the page instead, it stays in `uploads/`.

To fill the empty places with the photos from `assets/images`:

```sh
pnpm photos:import          # only shows what would happen, and where
pnpm photos:import --apply  # asks, then uploads the photos and places them
```

It uses the database and Blob store that `.env.local` points to, unless the shell sets `POSTGRES_URL` or `BLOB_READ_WRITE_TOKEN`. Run `pnpm db:migrate` first. A place that already has a photo, even a hidden one, is left alone, so it is safe to run again.

The files have fixed names in `images/site/import/`. Do not import into two databases that share one Blob store: deleting a photo in one would break it in the other.

## Contact page

People book at `/contact`. `?service=couple` chooses a service in the form, by its `value`. `lib/inquiries/form-options.ts` loads what the form offers, and the form still works when one of the lists cannot be loaded.

The calendar asks `getAvailableDays` in `lib/actions/booking.actions.ts` for the open days, a month at a time. It and `createInquiry` both use the hours from `lib/bookings/hours.ts`, so the calendar never offers a day that is refused later.

After sending, people land on `/contact/thank-you`, which has an address of its own so that visits to it can be counted.

## Visitor counts

Vercel Web Analytics and Speed Insights run on the live site only, from `components/visitor-counts.tsx`. The numbers that matter are the visits to `/contact` and `/contact/thank-you`. `lib/analytics/clean-event.ts` leaves out `/ops`, `/login`, `/signup` and `/auth`, and removes everything after the `?` except `service`.

## Error log

`instrumentation.ts` writes one line of JSON to the server log for each request that fails:

```json
{"event":"request-failed","id":"1234567","route":"/contact","method":"GET","type":"render","error":"PostgresError 23505","stack":["at …"]}
```

In Vercel, search the logs for `request-failed`. When a page fails, `id` is the digest that the visitor sees.

Never log a whole error or its message, because a failed query holds everything that the client typed. Use `describeError` from `lib/describe-error.ts`. In production, `console.error` also shortens any error that it is given, which covers the copies that Next.js prints itself.

## Privacy page

The words of `/privacy` are in `content/privacy.ts`. Change them in the same pull request as anything that collects, stores or shares personal details. A test fails when `booking_requests` gets a column that the page does not cover.

## Booking requests

Contact form messages and the old booking form both fill `booking_requests`, which `/ops` shows. `createInquiry` in `lib/actions/inquiry.actions.ts` saves a contact form message, then emails the client and `BOOKING_NOTIFICATION_EMAIL`. The form and the server share the rules in `lib/inquiries/schema.ts`.

Admins work through the requests in the Bookings tab of `/ops`. `lib/bookings/steps.ts` says what can be done in each status, and `lib/actions/booking-steps.actions.ts` does it:

| Step | What it does | Email to the client |
| --- | --- | --- |
| Confirm | Sets the final service, `scheduled_date`, `scheduled_time` and location | Optional |
| Reschedule | Changes them | Optional |
| Cancel | Frees the time, and keeps it in the row | Optional |
| Complete | Marks the session as done | None |
| Reopen | Makes it a request again and clears the time | None |

Two confirmed sessions cannot have the same date and time, because a unique index refuses the second one. The booking is saved before its email is sent. If the email fails, `/ops` says so and offers to send it again. A location that the admin types is saved in `other_location`, and `location_id` is then empty.

A day without a time is `YYYY-MM-DD` text, never a `Date`. `lib/dates.ts` works out today in Denver, because the server runs in UTC.

## Change the database

1. Edit `lib/db/schema.ts`.
2. Run `pnpm db:generate` and commit the new files in `drizzle/migrations`.
3. Run `pnpm db:migrate`. It changes the database that `POSTGRES_URL` points to, so check that first.

Production deploys on Vercel run `pnpm db:migrate` before they build (`vercel-build` in `package.json`). If a migration fails, the deploy stops and the live site stays as it was. Preview deploys never run migrations, so a pull request cannot change a database before it is merged.

The old version of the site keeps running until the deploy finishes, so a migration must also work with the code that is already live.

## Checks

CI runs these on every pull request and on every push to `main`:

```sh
pnpm lint
pnpm typecheck
pnpm test        # pnpm test:watch runs tests again as you edit
pnpm build
```

There are two kinds of test:

- **Unit tests**, `*.test.ts`, have no database. Run only these with `pnpm vitest run --project unit`. One that needs a browser starts with `// @vitest-environment jsdom`.
- **Database tests**, `*.db.test.ts`, need Postgres, so run `pnpm compose` first. Each run recreates a database called `bookings_test` and applies the migrations, and each test starts with empty tables. Your `app` database is not touched.

Tests do not read `.env.local`. They use the Postgres from `pnpm compose` unless the shell sets `POSTGRES_URL`, and they refuse to run if that is not on `localhost` or `127.0.0.1`.

No test sends email. `lib/email/send-email.ts` is replaced by `tests/mocks/send-email.ts`, which records each email in `sentEmails`.
