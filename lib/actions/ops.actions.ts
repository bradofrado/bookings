'use server';

import { db } from '../db';
import {
  bookingServices,
  bookingLocations,
  bookingAvailability,
  bookingAvailabilityExceptions,
  bookingRequests,
} from '../db/schema';
import { eq, asc, desc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/admin';
import { isGallerySpotKey, type GallerySpotKey } from '@/lib/photos/spots';
import { isServicePage, type ServicePage } from '@/lib/services/pages';

// ─── Services ────────────────────────────────────────────────────────────────

/** Types do not protect an action, because anyone can call it with any value. */
function checkServicePlacement(data: { page?: unknown; requiresGallery?: unknown }) {
  if (data.page != null && !isServicePage(data.page)) {
    return { success: false as const, error: 'Unknown page' };
  }
  if (data.requiresGallery != null && !isGallerySpotKey(data.requiresGallery)) {
    return { success: false as const, error: 'Unknown gallery' };
  }
}

export async function getAllServices() {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const services = await db
      .select()
      .from(bookingServices)
      .orderBy(asc(bookingServices.displayOrder));
    return { success: true as const, data: services };
  } catch (error) {
    console.error('Failed to fetch services:', error);
    return { success: false as const, error: 'Failed to load services' };
  }
}

export async function createService(data: {
  value: string;
  label: string;
  description: string | null;
  price: number;
  duration: number;
  page?: ServicePage | null;
  requiresGallery?: GallerySpotKey | null;
  isActive: boolean;
  displayOrder: number;
}) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  const invalid = checkServicePlacement(data);
  if (invalid) return invalid;

  try {
    const [service] = await db.insert(bookingServices).values(data).returning();
    revalidatePath('/', 'layout');
    return { success: true as const, data: service };
  } catch (error) {
    console.error('Failed to create service:', error);
    return { success: false as const, error: 'Failed to create service' };
  }
}

export async function updateService(
  id: number,
  data: {
    value?: string;
    label?: string;
    description?: string | null;
    price?: number;
    duration?: number;
    page?: ServicePage | null;
    requiresGallery?: GallerySpotKey | null;
    isActive?: boolean;
    displayOrder?: number;
  }
) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  const invalid = checkServicePlacement(data);
  if (invalid) return invalid;

  try {
    const [service] = await db
      .update(bookingServices)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(bookingServices.id, id))
      .returning();
    revalidatePath('/', 'layout');
    return { success: true as const, data: service };
  } catch (error) {
    console.error('Failed to update service:', error);
    return { success: false as const, error: 'Failed to update service' };
  }
}

export async function deleteService(id: number) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    await db.delete(bookingServices).where(eq(bookingServices.id, id));
    revalidatePath('/', 'layout');
    return { success: true as const };
  } catch (error) {
    console.error('Failed to delete service:', error);
    return {
      success: false as const,
      error: 'Failed to delete service. It may be referenced by existing bookings.',
    };
  }
}

export async function reorderServices(
  updates: Array<{ id: number; displayOrder: number }>
) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    await db.transaction(async (tx) => {
      for (const { id, displayOrder } of updates) {
        await tx
          .update(bookingServices)
          .set({ displayOrder, updatedAt: new Date() })
          .where(eq(bookingServices.id, id));
      }
    });
    revalidatePath('/', 'layout');
    return { success: true as const };
  } catch (error) {
    console.error('Failed to reorder services:', error);
    return { success: false as const, error: 'Failed to reorder services' };
  }
}

// ─── Locations ───────────────────────────────────────────────────────────────

export async function getAllLocations() {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const locations = await db
      .select()
      .from(bookingLocations)
      .orderBy(asc(bookingLocations.displayOrder));
    return { success: true as const, data: locations };
  } catch (error) {
    console.error('Failed to fetch locations:', error);
    return { success: false as const, error: 'Failed to load locations' };
  }
}

export async function createLocation(data: {
  value: string;
  name: string;
  imageUrl: string | null;
  address: string | null;
  isActive: boolean;
  displayOrder: number;
}) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const [location] = await db.insert(bookingLocations).values(data).returning();
    revalidatePath('/', 'layout');
    return { success: true as const, data: location };
  } catch (error) {
    console.error('Failed to create location:', error);
    return { success: false as const, error: 'Failed to create location' };
  }
}

export async function updateLocation(
  id: number,
  data: {
    value?: string;
    name?: string;
    imageUrl?: string | null;
    address?: string | null;
    isActive?: boolean;
    displayOrder?: number;
  }
) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const [location] = await db
      .update(bookingLocations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(bookingLocations.id, id))
      .returning();
    revalidatePath('/', 'layout');
    return { success: true as const, data: location };
  } catch (error) {
    console.error('Failed to update location:', error);
    return { success: false as const, error: 'Failed to update location' };
  }
}

export async function deleteLocation(id: number) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    await db.delete(bookingLocations).where(eq(bookingLocations.id, id));
    revalidatePath('/', 'layout');
    return { success: true as const };
  } catch (error) {
    console.error('Failed to delete location:', error);
    return {
      success: false as const,
      error: 'Failed to delete location. It may be referenced by existing bookings.',
    };
  }
}

export async function reorderLocations(
  updates: Array<{ id: number; displayOrder: number }>
) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    await db.transaction(async (tx) => {
      for (const { id, displayOrder } of updates) {
        await tx
          .update(bookingLocations)
          .set({ displayOrder, updatedAt: new Date() })
          .where(eq(bookingLocations.id, id));
      }
    });
    revalidatePath('/', 'layout');
    return { success: true as const };
  } catch (error) {
    console.error('Failed to reorder locations:', error);
    return { success: false as const, error: 'Failed to reorder locations' };
  }
}

// ─── Availability ────────────────────────────────────────────────────────────

export async function getAllAvailability() {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const availability = await db
      .select()
      .from(bookingAvailability)
      .orderBy(asc(bookingAvailability.dayOfWeek), asc(bookingAvailability.startTime));
    return { success: true as const, data: availability };
  } catch (error) {
    console.error('Failed to fetch availability:', error);
    return { success: false as const, error: 'Failed to load availability' };
  }
}

export async function createAvailability(data: {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  isActive: boolean;
}) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const [slot] = await db.insert(bookingAvailability).values(data).returning();
    revalidatePath('/ops');
    revalidatePath('/');
    return { success: true as const, data: slot };
  } catch (error) {
    console.error('Failed to create availability:', error);
    return { success: false as const, error: 'Failed to create availability slot' };
  }
}

export async function updateAvailability(
  id: number,
  data: {
    dayOfWeek?: number;
    startTime?: string;
    endTime?: string;
    effectiveFrom?: string | null;
    effectiveUntil?: string | null;
    isActive?: boolean;
  }
) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const [slot] = await db
      .update(bookingAvailability)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(bookingAvailability.id, id))
      .returning();
    revalidatePath('/ops');
    revalidatePath('/');
    return { success: true as const, data: slot };
  } catch (error) {
    console.error('Failed to update availability:', error);
    return { success: false as const, error: 'Failed to update availability slot' };
  }
}

export async function deleteAvailability(id: number) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    await db.delete(bookingAvailability).where(eq(bookingAvailability.id, id));
    revalidatePath('/ops');
    revalidatePath('/');
    return { success: true as const };
  } catch (error) {
    console.error('Failed to delete availability:', error);
    return { success: false as const, error: 'Failed to delete availability slot' };
  }
}

// ─── Availability Exceptions (Blackouts) ─────────────────────────────────────

export async function getAllExceptions() {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const exceptions = await db
      .select()
      .from(bookingAvailabilityExceptions)
      .orderBy(asc(bookingAvailabilityExceptions.date));
    return { success: true as const, data: exceptions };
  } catch (error) {
    console.error('Failed to fetch exceptions:', error);
    return { success: false as const, error: 'Failed to load exceptions' };
  }
}

export async function createException(data: {
  date: string;
  type: string;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
}) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const [exception] = await db
      .insert(bookingAvailabilityExceptions)
      .values(data)
      .returning();
    revalidatePath('/ops');
    revalidatePath('/');
    return { success: true as const, data: exception };
  } catch (error) {
    console.error('Failed to create exception:', error);
    return { success: false as const, error: 'Failed to create exception' };
  }
}

export async function updateException(
  id: number,
  data: {
    date?: string;
    type?: string;
    allDay?: boolean;
    startTime?: string | null;
    endTime?: string | null;
    reason?: string | null;
  }
) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const [exception] = await db
      .update(bookingAvailabilityExceptions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(bookingAvailabilityExceptions.id, id))
      .returning();
    revalidatePath('/ops');
    revalidatePath('/');
    return { success: true as const, data: exception };
  } catch (error) {
    console.error('Failed to update exception:', error);
    return { success: false as const, error: 'Failed to update exception' };
  }
}

export async function deleteException(id: number) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    await db
      .delete(bookingAvailabilityExceptions)
      .where(eq(bookingAvailabilityExceptions.id, id));
    revalidatePath('/ops');
    revalidatePath('/');
    return { success: true as const };
  } catch (error) {
    console.error('Failed to delete exception:', error);
    return { success: false as const, error: 'Failed to delete exception' };
  }
}

// ─── Bookings ────────────────────────────────────────────────────────────────

export async function getAllBookings() {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const bookings = await db.query.bookingRequests.findMany({
      with: {
        service: true,
        location: true,
      },
      orderBy: desc(bookingRequests.createdAt),
    });
    return { success: true as const, data: bookings };
  } catch (error) {
    console.error('Failed to fetch bookings:', error);
    return { success: false as const, error: 'Failed to load bookings' };
  }
}

export async function updateBookingStatus(
  id: number,
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const updateData: {
      status: string;
      updatedAt: Date;
      confirmedAt?: Date;
    } = {
      status,
      updatedAt: new Date(),
    };

    if (status === 'confirmed') {
      updateData.confirmedAt = new Date();
    }

    const [booking] = await db
      .update(bookingRequests)
      .set(updateData)
      .where(eq(bookingRequests.id, id))
      .returning();

    revalidatePath('/ops');
    return { success: true as const, data: booking };
  } catch (error) {
    console.error('Failed to update booking status:', error);
    return { success: false as const, error: 'Failed to update booking status' };
  }
}
