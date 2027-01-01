import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as opsActions from '@/lib/actions/ops.actions';
import { db } from '@/lib/db';
import {
  bookingAvailability,
  bookingAvailabilityExceptions,
  bookingLocations,
  bookingRequests,
  bookingServices,
} from '@/lib/db/schema';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const service = {
  value: 'couple', label: 'Couple', description: null, price: 10000, duration: 40,
  isActive: true, displayOrder: 0,
};
const location = {
  value: 'park', name: 'Park', imageUrl: null, address: null, isActive: true, displayOrder: 0,
};
const availability = {
  dayOfWeek: 1, startTime: '09:00:00', endTime: '17:00:00',
  effectiveFrom: null, effectiveUntil: null, isActive: true,
};
const exception = {
  date: '2030-01-15', type: 'blackout', allDay: true, startTime: null, endTime: null, reason: null,
};

/**
 * Valid arguments for every action, used against the rows from `seed`. Row 1 is
 * used by a booking and row 2 is free to delete.
 */
const calls: { [Name in keyof typeof opsActions]: Parameters<(typeof opsActions)[Name]> } = {
  getAllServices: [],
  createService: [{ ...service, value: 'new' }],
  updateService: [1, { price: 1 }],
  deleteService: [2],
  reorderServices: [[{ id: 1, displayOrder: 5 }]],
  getAllLocations: [],
  createLocation: [{ ...location, value: 'new' }],
  updateLocation: [1, { name: 'Changed' }],
  deleteLocation: [2],
  reorderLocations: [[{ id: 1, displayOrder: 5 }]],
  getAllAvailability: [],
  createAvailability: [{ ...availability, dayOfWeek: 3 }],
  updateAvailability: [1, { isActive: false }],
  deleteAvailability: [2],
  getAllExceptions: [],
  createException: [{ ...exception, date: '2030-03-01' }],
  updateException: [1, { reason: 'Changed' }],
  deleteException: [2],
  getAllBookings: [],
  updateBookingStatus: [1, 'confirmed'],
};

// Comes from the module, so an action that is added later is tested as well.
const names = Object.keys(opsActions) as (keyof typeof opsActions)[];

function call(name: keyof typeof opsActions) {
  const action = opsActions[name] as (...args: unknown[]) => Promise<{ success: boolean }>;
  return action(...(calls[name] ?? []));
}

async function seed() {
  await db.insert(bookingServices).values([service, { ...service, value: 'unused' }]);
  await db.insert(bookingLocations).values([location, { ...location, value: 'unused' }]);
  await db.insert(bookingAvailability).values([availability, { ...availability, dayOfWeek: 2 }]);
  await db
    .insert(bookingAvailabilityExceptions)
    .values([exception, { ...exception, date: '2030-02-01' }]);
  await db.insert(bookingRequests).values({
    name: 'Test Client', email: 'client@example.com', phone: '555-0100',
    serviceId: 1, locationId: 1, requestedDate: '2030-01-16', requestedTime: '17:00:00',
  });
}

async function readEverything() {
  return {
    services: await db.select().from(bookingServices).orderBy(bookingServices.id),
    locations: await db.select().from(bookingLocations).orderBy(bookingLocations.id),
    availability: await db.select().from(bookingAvailability).orderBy(bookingAvailability.id),
    exceptions: await db
      .select()
      .from(bookingAvailabilityExceptions)
      .orderBy(bookingAvailabilityExceptions.id),
    bookings: await db.select().from(bookingRequests).orderBy(bookingRequests.id),
  };
}

// Every query goes through one of these two.
const query = vi.spyOn(db.$client, 'unsafe');
const transaction = vi.spyOn(db.$client, 'begin');

beforeEach(async () => {
  await seed();
  vi.mocked(revalidatePath).mockClear();
});

describe('ops actions', () => {
  it('have test arguments here for every export', () => {
    expect(Object.keys(calls).sort()).toEqual([...names].sort());
  });

  describe.each(notAdmins)('called by %s', (_, user) => {
    it.each(names)('%s is refused and does not touch the database', async (name) => {
      signInAs(user);
      const before = await readEverything();
      query.mockClear();
      transaction.mockClear();

      const result = await call(name);

      expect(result).toEqual({ success: false, error: 'Not authorized' });
      expect(query).not.toHaveBeenCalled();
      expect(transaction).not.toHaveBeenCalled();
      expect(revalidatePath).not.toHaveBeenCalled();
      expect(await readEverything()).toEqual(before);
    });
  });

  describe('called by an admin', () => {
    it.each(names)('%s works', async (name) => {
      signInAs(adminUser);
      const before = await readEverything();

      const result = await call(name);

      expect(result).toMatchObject({ success: true });
      const after = await readEverything();
      if (name.startsWith('getAll')) {
        expect(after).toEqual(before);
        expect((result as { data?: unknown[] }).data).not.toHaveLength(0);
      } else {
        expect(after).not.toEqual(before);
      }
    });
  });
});

describe('service page and gallery', () => {
  beforeEach(() => signInAs(adminUser));

  it('can be set and cleared', async () => {
    const placed = { page: 'portraits', requiresGallery: 'portraits.brand' } as const;
    expect(await opsActions.createService({ ...service, value: 'new', ...placed })).toMatchObject({
      success: true,
      data: placed,
    });
    expect(await opsActions.updateService(1, placed)).toMatchObject({ success: true, data: placed });

    // An update that leaves them out keeps them.
    expect(await opsActions.updateService(1, { price: 1 })).toMatchObject({ data: placed });

    const cleared = { page: null, requiresGallery: null };
    expect(await opsActions.updateService(1, cleared)).toMatchObject({
      success: true,
      data: cleared,
    });
  });

  it.each([
    ['an unknown page', { page: 'weddings' }, 'Unknown page'],
    ['an empty page', { page: '' }, 'Unknown page'],
    ['an unknown gallery', { requiresGallery: 'portraits.pets' }, 'Unknown gallery'],
    ['a spot that is not a gallery', { requiresGallery: 'home.hero' }, 'Unknown gallery'],
  ])('refuses %s', async (_, data, error) => {
    const before = await readEverything();
    const refused = { success: false, error };

    // The types refuse these too, but a caller can send anything.
    expect(await opsActions.updateService(1, data as object)).toEqual(refused);
    expect(
      await opsActions.createService({ ...service, value: 'new', ...(data as object) })
    ).toEqual(refused);

    expect(await readEverything()).toEqual(before);
  });
});

it.each([
  'createService', 'updateService', 'deleteService', 'reorderServices',
  'createLocation', 'updateLocation', 'deleteLocation', 'reorderLocations',
] as const)('%s refreshes every page', async (name) => {
  signInAs(adminUser);
  await call(name);
  expect(vi.mocked(revalidatePath).mock.calls).toEqual([['/', 'layout']]);
});
