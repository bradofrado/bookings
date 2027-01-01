import { readFileSync } from 'node:fs';
import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { getActiveServices } from '@/lib/actions/booking.actions';
import { db } from '@/lib/db';
import { bookingServices, photoPlacements, photos } from '@/lib/db/schema';
import { getGalleriesWithPhotos } from '@/lib/photos/queries';
import type { PhotoSpotKey } from '@/lib/photos/spots';
import type { InsertBookingService } from '@/lib/types/booking.types';
import { getFromPrice, getPublicServices, getPublicServicesByPage } from './queries';

async function addService(value: string, options: Partial<InsertBookingService> = {}) {
  await db
    .insert(bookingServices)
    .values({ value, label: value, price: 15000, duration: 40, ...options });
}

const addBrandShoot = () =>
  addService('brand-shoot', { page: 'portraits', requiresGallery: 'portraits.brand' });

async function addPhoto(name: string, spot: PhotoSpotKey, isVisible = true) {
  const [photo] = await db
    .insert(photos)
    .values({
      url: `https://blob.example/${name}.jpg`,
      pathname: `${name}.jpg`,
      alt: name,
      width: 1200,
      height: 800,
    })
    .returning();
  await db.insert(photoPlacements).values({ spot, photoId: photo.id, isVisible });
}

const publicValues = async () => (await getPublicServices()).map(({ value }) => value);

describe('getPublicServices', () => {
  it('returns active services in display order, and settles ties by age', async () => {
    await addService('last', { displayOrder: 3 });
    await addService('tie-1', { displayOrder: 2 });
    await addService('tie-2', { displayOrder: 2 });
    await addService('first', { displayOrder: 1 });
    await addService('inactive', { displayOrder: 0, isActive: false });

    expect(await publicValues()).toEqual(['first', 'tie-1', 'tie-2', 'last']);
  });

  it('hides Brand Shoot while its gallery has no photos', async () => {
    await addBrandShoot();
    await addPhoto('other', 'portraits.individuals');

    expect(await publicValues()).toEqual([]);
    expect(await getGalleriesWithPhotos()).toEqual(['portraits.individuals']);
  });

  it('hides Brand Shoot while its only photo is hidden', async () => {
    await addBrandShoot();
    await addPhoto('brand', 'portraits.brand', false);

    expect(await publicValues()).toEqual([]);
    expect(await getGalleriesWithPhotos()).toEqual([]);
  });

  it('shows Brand Shoot once, however many visible photos it has', async () => {
    await addBrandShoot();
    await addPhoto('brand-1', 'portraits.brand');
    expect(await publicValues()).toEqual(['brand-shoot']);
    expect(await getGalleriesWithPhotos()).toEqual(['portraits.brand']);

    await addPhoto('brand-2', 'portraits.brand');
    expect(await publicValues()).toEqual(['brand-shoot']);
  });

  it('shows Brand Shoot without photos when the switch is off', async () => {
    await addBrandShoot();
    await db
      .update(bookingServices)
      .set({ requiresGallery: null })
      .where(eq(bookingServices.value, 'brand-shoot'));

    expect(await publicValues()).toEqual(['brand-shoot']);
  });

  it('keeps an inactive service hidden when its gallery has photos', async () => {
    await addService('brand-shoot', { requiresGallery: 'portraits.brand', isActive: false });
    await addPhoto('brand', 'portraits.brand');

    expect(await publicValues()).toEqual([]);
  });
});

it('leaves Brand Shoot in the current booking form', async () => {
  await addBrandShoot();

  const result = await getActiveServices();

  expect(result.success && result.data.map(({ value }) => value)).toEqual(['brand-shoot']);
});

it('getPublicServicesByPage groups services in order and leaves out those with no page', async () => {
  await addService('extended-family', { page: 'families', displayOrder: 2 });
  await addService('small-family', { page: 'families', displayOrder: 1 });
  await addService('couple', { page: 'couples' });
  await addService('no-page');
  await addBrandShoot();

  const byPage = await getPublicServicesByPage();

  expect(byPage.couples.map(({ value }) => value)).toEqual(['couple']);
  expect(byPage.families.map(({ value }) => value)).toEqual(['small-family', 'extended-family']);
  expect(byPage.portraits).toEqual([]);
});

describe('getFromPrice', () => {
  it('is the lowest public price on the page', async () => {
    await addService('extended-family', { page: 'families', price: 25000, displayOrder: 1 });
    await addService('small-family', { page: 'families', price: 15000, displayOrder: 2 });
    await addService('old-family', { page: 'families', price: 5000, isActive: false });
    await addService('couple', { page: 'couples', price: 10000 });

    expect(await getFromPrice('families')).toBe(15000);
  });

  it('is null when the page has no public service', async () => {
    await addBrandShoot();

    expect(await getFromPrice('portraits')).toBeNull();
    expect(await getFromPrice('couples')).toBeNull();
  });
});

describe('the migration that adds the columns', () => {
  const statements = readFileSync('drizzle/migrations/0003_add_service_pages.sql', 'utf8').split(
    '--> statement-breakpoint'
  );

  /** Runs the migration on a table without the columns, then undoes everything. */
  async function migrateWith(values: string[]) {
    const undo = new Error('undo');
    let rows: Record<string, unknown>[] = [];
    await db
      .transaction(async (tx) => {
        await tx.execute(
          sql`alter table booking_services drop column page, drop column requires_gallery`
        );
        for (const value of values) {
          await tx.execute(
            sql`insert into booking_services (value, label, price, duration) values (${value}, 'Label', 15000, 40)`
          );
        }
        for (const statement of statements) await tx.execute(sql.raw(statement));
        rows = [
          ...(await tx.execute(
            sql`select value, page, requires_gallery, label, price from booking_services order by id`
          )),
        ];
        throw undo;
      })
      .catch((error) => {
        if (error !== undo) throw error;
      });
    return rows;
  }

  const row = (value: string, page: string | null, requires_gallery: string | null = null) => ({
    value, page, requires_gallery, label: 'Label', price: 15000,
  });

  it('fills the services it knows', async () => {
    expect(
      await migrateWith([
        'couple', 'small-family', 'medium-family', 'extended-family', 'individual', 'brand-shoot',
      ])
    ).toEqual([
      row('couple', 'couples'),
      row('small-family', 'families'),
      row('medium-family', 'families'),
      row('extended-family', 'families'),
      row('individual', 'portraits'),
      row('brand-shoot', 'portraits', 'portraits.brand'),
    ]);
  });

  it('works when services are missing or renamed', async () => {
    expect(await migrateWith(['couple', 'branding'])).toEqual([
      row('couple', 'couples'),
      row('branding', null),
    ]);
    expect(await migrateWith([])).toEqual([]);
  });
});
