import 'server-only';
import { cache } from 'react';
import { and, asc, eq, exists, isNull, or } from 'drizzle-orm';
import { db } from '@/lib/db';
import { bookingServices, photoPlacements } from '@/lib/db/schema';
import type { BookingService } from '@/lib/types/booking.types';
import type { ServicePage } from './pages';

/**
 * The services that visitors may see, in display order: active, and with a
 * visible photo in the gallery that the service requires, if it requires one.
 *
 * Throws when the database fails, so that a page never claims that there are no
 * services. Loads once while rendering a page, however often it is called.
 */
export const getPublicServices = cache(async (): Promise<BookingService[]> => {
  const visiblePhoto = db
    .select({ id: photoPlacements.id })
    .from(photoPlacements)
    .where(
      and(
        eq(photoPlacements.spot, bookingServices.requiresGallery),
        eq(photoPlacements.isVisible, true)
      )
    );

  return db
    .select()
    .from(bookingServices)
    .where(
      and(
        eq(bookingServices.isActive, true),
        or(isNull(bookingServices.requiresGallery), exists(visiblePhoto))
      )
    )
    // The id settles ties, so services with the same order never swap places.
    .orderBy(asc(bookingServices.displayOrder), asc(bookingServices.id));
});

/** The public services of each page. Leaves out services that have no page. */
export async function getPublicServicesByPage(): Promise<
  Record<ServicePage, BookingService[]>
> {
  const services = await getPublicServices();
  const on = (page: ServicePage) =>
    services.filter((service) => service.page === page);
  return {
    couples: on('couples'),
    families: on('families'),
    portraits: on('portraits'),
  };
}

/** The lowest price on the page in cents, or null when it has no service. */
export async function getFromPrice(page: ServicePage): Promise<number | null> {
  const services = (await getPublicServicesByPage())[page];
  if (services.length === 0) return null;
  return Math.min(...services.map((service) => service.price));
}
