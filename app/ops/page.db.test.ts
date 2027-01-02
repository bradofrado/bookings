import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import OpsPage from '@/app/ops/page';
import { listImages } from '@/lib/blob/upload';
import { db } from '@/lib/db';
import { bookingRequests, bookingServices } from '@/lib/db/schema';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));
vi.mock('@/lib/blob/upload', () => ({ listImages: vi.fn(async () => ({ blobs: [] })) }));
// The real one throws too, which is what stops the page.
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect to ${path}`);
  },
}));

const query = vi.spyOn(db.$client, 'unsafe');

beforeEach(() => {
  query.mockClear();
  vi.mocked(listImages).mockClear();
});

describe('/ops', () => {
  it.each(notAdmins)('redirects %s before loading anything', async (_, user) => {
    signInAs(user);

    await expect(OpsPage()).rejects.toThrow('redirect to /');

    expect(query).not.toHaveBeenCalled();
    expect(listImages).not.toHaveBeenCalled();
  });

  it('opens for an admin', async () => {
    signInAs(adminUser);

    expect(await OpsPage()).toBeTruthy();
    expect(query).toHaveBeenCalled();
  });

  it('shows old bookings and new requests, with or without a service', async () => {
    signInAs(adminUser);
    await db
      .insert(bookingServices)
      .values({ value: 'couple', label: 'Couple session', price: 10000, duration: 40 });
    await db.insert(bookingRequests).values([
      {
        name: 'Old Booking', email: 'old@example.com', phone: '555-0100', serviceId: 1,
        requestedDate: '2030-01-16', requestedTime: '17:00:00', status: 'confirmed',
        scheduledDate: '2030-01-16', scheduledTime: '17:00:00',
      },
      {
        name: 'New Request', email: 'new@example.com', contactMethod: 'email', serviceId: 1,
        preferredDates: [{ date: '2030-02-01', timeOfDay: 'morning' }],
        preferredLocations: [{ id: 1, name: 'Park' }], notes: 'Hello',
      },
      {
        name: 'Other Request', email: 'other@example.com', contactMethod: 'email',
        datesFlexible: true, otherLocation: 'A barn', notes: 'Hello',
      },
    ]);

    const html = renderToStaticMarkup(await OpsPage());
    const row = (name: string) => html.split('<tr').find((part) => part.includes(name));

    expect(row('Old Booking')).toContain('Couple session');
    expect(row('Old Booking')).toContain('5:00 PM');
    expect(row('New Request')).toContain('Couple session');
    expect(row('New Request')).toContain('Feb 1, 2030');
    expect(row('New Request')).toContain('Preferred, morning');
    expect(row('Other Request')).toContain('Something else');
    expect(row('Other Request')).toContain('Flexible');
  });
});
