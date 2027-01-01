import { asc, eq } from 'drizzle-orm';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { photoPlacements, photos } from '@/lib/db/schema';
import { photoSpots, type PhotoSpotKey } from '@/lib/photos/spots';
import { importSitePhotos, sitePhotos, spotPhotos } from '@/scripts/import-site-photos';
import { put, storedFiles, storeToken, storeUrl } from '@/tests/mocks/blob';

vi.mock('@vercel/blob', () => import('@/tests/mocks/blob'));

beforeEach(() => {
  vi.stubEnv('BLOB_READ_WRITE_TOKEN', storeToken);
  storedFiles.clear();
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());

/** Runs the import with a small picture in place of every large original. */
async function run({ apply = true, answer = true, whileAsking = async () => {} } = {}) {
  const lines: string[] = [];
  const confirm = vi.fn(async () => {
    await whileAsking();
    return answer;
  });
  const picture = await sharp({
    create: { width: 30, height: 20, channels: 3, background: '#336699' },
  })
    .jpeg()
    .toBuffer();
  await importSitePhotos({
    apply, confirm, log: (line) => void lines.push(line), readOriginal: async () => picture,
  });
  return { confirm, output: lines.join('\n') };
}

async function addOwnPhoto(spots: PhotoSpotKey[], isVisible = true) {
  const [photo] = await db
    .insert(photos)
    .values({
      url: `${storeUrl}/images/site/own.jpg`, pathname: 'images/site/own.jpg',
      alt: 'Own photo', width: 30, height: 20,
    })
    .returning();
  await db
    .insert(photoPlacements)
    .values(spots.map((spot) => ({ spot, photoId: photo.id, isVisible })));
}

/** The names of the photos in each spot that has any, in order. */
async function readSpots() {
  const rows = await db
    .select({ spot: photoPlacements.spot, pathname: photos.pathname })
    .from(photoPlacements)
    .innerJoin(photos, eq(photoPlacements.photoId, photos.id))
    .orderBy(asc(photoPlacements.displayOrder), asc(photoPlacements.id));
  const spots: Record<string, string[]> = {};
  for (const { spot, pathname } of rows) {
    (spots[spot] ??= []).push(pathname.split('/').pop()!.replace('.jpg', ''));
  }
  return spots;
}

async function readRows() {
  return {
    photos: await db.select().from(photos).orderBy(photos.id),
    placements: await db.select().from(photoPlacements).orderBy(photoPlacements.id),
  };
}

describe('photos:import', () => {
  it('fills every spot in order with the real photos, except brand', async () => {
    await importSitePhotos({ apply: true, confirm: async () => true, log: () => {} });

    expect(await readSpots()).toEqual(spotPhotos);
    expect(Object.keys(spotPhotos).sort()).toEqual(
      photoSpots.map(({ key }) => key).filter((key) => key !== 'portraits.brand').sort()
    );

    const rows = await db.select().from(photos);
    expect(rows).toHaveLength(20);
    for (const { pathname, url, width, height } of rows) {
      expect(url).toBe(`${storeUrl}/${pathname}`);
      const file = await sharp(storedFiles.get(pathname)!).metadata();
      expect(file).toMatchObject({ format: 'jpeg', width, height });
      expect(file.orientation).toBeUndefined();
      expect(Math.max(width, height)).toBe(2560);
    }
  }, 120_000);

  it('changes and uploads nothing the second time', async () => {
    await run();
    const before = await readRows();
    put.mockClear();

    const { confirm, output } = await run();

    expect(output).toContain('Nothing to do');
    expect(confirm).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(await readRows()).toEqual(before);
  });

  it.each([true, false])('keeps the photo in a spot that has one (visible: %s)', async (visible) => {
    await addOwnPhoto(['home.hero', 'couples.gallery'], visible);

    await run();

    expect(await readSpots()).toEqual({
      ...spotPhotos, 'home.hero': ['own'], 'couples.gallery': ['own'],
    });
  });

  it('keeps a photo that is added while the script waits for an answer', async () => {
    await run({ whileAsking: () => addOwnPhoto(['home.hero']) });

    expect(await readSpots()).toEqual({ ...spotPhotos, 'home.hero': ['own'] });
  });

  it('only shows the plan, the database and the store without --apply', async () => {
    const { confirm, output } = await run({ apply: false });

    expect(output).toContain('/bookings_test');
    expect(output).not.toContain('password');
    expect(output).toContain('store.public.blob.vercel-storage.com');
    expect(output).not.toContain('secret');
    expect(output).toContain('couples.gallery: ellis-4, ellis-7, ellis-3, ellis-1, ellis-5');
    expect(output).toContain('would upload 20 photos and fill 25 spots');
    expect(confirm).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(await readRows()).toEqual({ photos: [], placements: [] });
  });

  it('changes nothing when the answer is no', async () => {
    const { confirm } = await run({ answer: false });

    expect(confirm).toHaveBeenCalledOnce();
    expect(put).not.toHaveBeenCalled();
    expect(await readRows()).toEqual({ photos: [], placements: [] });
  });

  it('refuses to upload without a Blob token', async () => {
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '');

    await expect(run()).rejects.toThrow('BLOB_READ_WRITE_TOKEN');
    expect(await readRows()).toEqual({ photos: [], placements: [] });
  });

  it('carries on after a run that stopped halfway', async () => {
    put.mockImplementationOnce(put.getMockImplementation()!);
    put.mockRejectedValueOnce(new Error('Blob is down'));
    await expect(run()).rejects.toThrow('Blob is down');
    expect(await readSpots()).toEqual({});
    put.mockClear();

    await run();

    expect(put).toHaveBeenCalledTimes(19);
    expect(await readSpots()).toEqual(spotPhotos);
  });

  it('describes every photo in one sentence that fits, without names', () => {
    const descriptions = Object.values(sitePhotos).map(({ alt }) => alt);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const alt of descriptions) {
      expect(alt.length).toBeLessThanOrEqual(300);
      expect(alt).not.toMatch(/kylie|ellis|arkell|barney|truscott/i);
    }
  });
});
