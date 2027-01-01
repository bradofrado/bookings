import { asc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as photoActions from '@/lib/actions/photo.actions';
import { db } from '@/lib/db';
import { bookingServices, photoPlacements, photos } from '@/lib/db/schema';
import { defaultPhoto, getSinglePhoto } from '@/lib/photos/queries';
import type { PhotoSpotKey } from '@/lib/photos/spots';
import { getPublicServices } from '@/lib/services/queries';
import { del, fetchFile, put, storedFiles, storeToken, storeUrl } from '@/tests/mocks/blob';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));
vi.mock('@vercel/blob', () => import('@/tests/mocks/blob'));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const {
  addToGallery, createPhoto, deletePhoto, discardUpload, listPhotos, removeFromSpot, reorderGallery,
  setPlacementVisible, setSinglePhoto, updatePhotoAlt,
} = photoActions;

const original = `${storeUrl}/uploads/IMG_1-x.jpg`;
const query = vi.spyOn(db.$client, 'unsafe');
const transaction = vi.spyOn(db.$client, 'begin');
const log = vi.spyOn(console, 'error');

beforeEach(() => {
  vi.stubEnv('BLOB_READ_WRITE_TOKEN', storeToken);
  vi.stubGlobal('fetch', fetchFile);
  log.mockImplementation(() => {});
  storedFiles.clear();
  vi.clearAllMocks();
  signInAs(adminUser);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** Adds photos with the ids 1, 2, 3 and so on, each with its file. */
async function addPhotos(count: number) {
  for (let n = 1; n <= count; n++) {
    const pathname = `images/site/${n}.jpg`;
    storedFiles.set(pathname, Buffer.from('photo'));
    await db.insert(photos).values({
      url: `${storeUrl}/${pathname}`, pathname, alt: `Photo ${n}`, width: 30, height: 20,
    });
  }
}

async function place(spot: PhotoSpotKey, photoId: number, displayOrder = 0) {
  await db.insert(photoPlacements).values({ spot, photoId, displayOrder });
}

async function photosIn(spot: PhotoSpotKey) {
  const rows = await db
    .select()
    .from(photoPlacements)
    .where(eq(photoPlacements.spot, spot))
    .orderBy(asc(photoPlacements.displayOrder), asc(photoPlacements.id));
  return rows.map((row) => row.photoId);
}

async function readEverything() {
  return {
    photos: await db.select().from(photos).orderBy(photos.id),
    placements: await db.select().from(photoPlacements).orderBy(photoPlacements.id),
    files: [...storedFiles.keys()].sort(),
  };
}

function jpeg(width = 300, height = 200) {
  return sharp({ create: { width, height, channels: 3, background: '#336699' } })
    .jpeg()
    .toBuffer();
}

describe('access', () => {
  /** Valid arguments for every action, used against the rows from `seed`. */
  const calls: { [Name in keyof typeof photoActions]: Parameters<(typeof photoActions)[Name]> } = {
    listPhotos: [],
    createPhoto: [{ url: original, alt: 'A field' }],
    discardUpload: [original],
    updatePhotoAlt: [1, 'Changed'],
    deletePhoto: [3],
    setSinglePhoto: ['home.hero', 2],
    addToGallery: ['couples.gallery', [3]],
    removeFromSpot: [1],
    setPlacementVisible: [1, false],
    reorderGallery: ['couples.gallery', [3, 2]],
  };
  // Comes from the module, so an action that is added later is tested as well.
  const names = Object.keys(photoActions) as (keyof typeof photoActions)[];

  function call(name: keyof typeof photoActions) {
    const action = photoActions[name] as (...args: unknown[]) => Promise<{ success: boolean }>;
    return action(...(calls[name] ?? []));
  }

  beforeEach(async () => {
    await addPhotos(3);
    await place('home.hero', 1);
    await place('couples.gallery', 1, 0);
    await place('couples.gallery', 2, 1);
    storedFiles.set('uploads/IMG_1-x.jpg', await jpeg());
  });

  it('has test arguments here for every export', () => {
    expect(Object.keys(calls).sort()).toEqual([...names].sort());
  });

  describe.each(notAdmins)('called by %s', (_, user) => {
    it.each(names)('%s is refused and touches nothing', async (name) => {
      signInAs(user);
      const before = await readEverything();
      vi.clearAllMocks();

      expect(await call(name)).toEqual({ success: false, error: 'Not authorized' });

      for (const spy of [query, transaction, fetchFile, put, del, revalidatePath]) {
        expect(spy).not.toHaveBeenCalled();
      }
      expect(await readEverything()).toEqual(before);
    });
  });

  it.each(names)('%s works for an admin', async (name) => {
    const before = await readEverything();

    expect(await call(name)).toMatchObject({ success: true });

    if (name === 'listPhotos') {
      expect(await readEverything()).toEqual(before);
      expect(revalidatePath).not.toHaveBeenCalled();
    } else {
      expect(await readEverything()).not.toEqual(before);
      // An original is not on any page, so there is nothing to refresh.
      if (name === 'discardUpload') expect(revalidatePath).not.toHaveBeenCalled();
      else expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
    }
  });
});

describe('discardUpload', () => {
  it('deletes only originals in this store', async () => {
    storedFiles.set('uploads/IMG_1-x.jpg', await jpeg());
    await addPhotos(1);

    for (const url of [`${storeUrl}/images/site/1.jpg`, 'https://example.com/uploads/a.jpg', '']) {
      expect(await discardUpload(url)).toMatchObject({ success: false });
    }
    expect(del).not.toHaveBeenCalled();

    expect(await discardUpload(original)).toEqual({ success: true });
    expect([...storedFiles.keys()]).toEqual(['images/site/1.jpg']);
  });
});

describe('createPhoto', () => {
  const upload = (file: Buffer) => storedFiles.set('uploads/IMG_1-x.jpg', file);
  const create = (alt = ' A field ') => createPhoto({ url: original, alt });

  async function expectNothingLeft() {
    expect(await readEverything()).toEqual({ photos: [], placements: [], files: [] });
    expect(revalidatePath).not.toHaveBeenCalled();
  }

  it('stores a smaller version, adds the row and deletes the original', async () => {
    upload(await jpeg(3000, 1500));

    const result = await create();

    const { photos: rows, files } = await readEverything();
    expect(result).toEqual({ success: true, data: rows[0] });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ alt: 'A field', width: 2560, height: 1280 });
    expect(rows[0].pathname).toMatch(/^images\/site\/.+\.jpg$/);
    expect(rows[0].url).toBe(`${storeUrl}/${rows[0].pathname}`);
    expect(files).toEqual([rows[0].pathname]);
    expect(await sharp(storedFiles.get(files[0])).metadata()).toMatchObject({
      format: 'jpeg', width: 2560, height: 1280,
    });
  });

  it.each([
    'https://example.com/uploads/a.jpg',
    'https://other.public.blob.vercel-storage.com/uploads/a.jpg',
    `${storeUrl}/images/site/1.jpg`,
  ])('neither fetches nor deletes %s', async (url) => {
    await addPhotos(1);

    expect(await createPhoto({ url, alt: 'A field' })).toMatchObject({ success: false });

    expect(fetchFile).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
    expect((await readEverything()).files).toEqual(['images/site/1.jpg']);
  });

  it.each([
    ['a file that is not an image', Buffer.from('hello'), /not a JPEG, PNG or WebP/],
    ['a HEIC photo', Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1heic', 'latin1'), /Export.*JPEG/],
    ['a file over 40 MB', Buffer.alloc(40 * 1024 * 1024 + 1), /larger than 40 MB/],
  ])('refuses %s and deletes it', async (_, file, message) => {
    upload(file);

    expect(await create()).toEqual({ success: false, error: expect.stringMatching(message) });
    await expectNothingLeft();
  });

  it.each([['  ', /Describe/], ['x'.repeat(301), /300/]])(
    'refuses a bad description',
    async (alt, message) => {
      upload(await jpeg());

      expect(await create(alt)).toEqual({ success: false, error: expect.stringMatching(message) });
      await expectNothingLeft();
    }
  );

  describe('leaves no row and no file when', () => {
    beforeEach(async () => void upload(await jpeg()));

    async function expectCleanFailure() {
      expect(await create()).toEqual({ success: false, error: expect.stringContaining('again') });
      await expectNothingLeft();
    }

    it('the download fails', async () => {
      fetchFile.mockRejectedValueOnce(new Error('offline'));
      await expectCleanFailure();
    });

    it('storing the new file fails', async () => {
      put.mockRejectedValueOnce(new Error('offline'));
      await expectCleanFailure();
    });

    it('storing the new file fails after it was stored', async () => {
      put.mockImplementationOnce(async (pathname, data) => {
        storedFiles.set(pathname, data);
        throw new Error('connection lost');
      });
      await expectCleanFailure();
    });

    it('adding the row fails', async () => {
      transaction.mockRejectedValueOnce(new Error('connection lost'));
      await expectCleanFailure();
    });

    it('deleting the original fails', async () => {
      del.mockRejectedValueOnce(new Error('offline'));
      await expectCleanFailure();
    });
  });
});

describe('listPhotos', () => {
  it('returns the newest first, with the spots that use each one', async () => {
    await addPhotos(2);
    await place('home.hero', 1);
    await place('couples.gallery', 1, 4);

    expect(await listPhotos()).toMatchObject({
      success: true,
      data: [
        { id: 2, placements: [] },
        {
          id: 1,
          placements: [
            { id: 1, spot: 'home.hero', isVisible: true },
            { id: 2, spot: 'couples.gallery', displayOrder: 4 },
          ],
        },
      ],
    });
  });
});

describe('updatePhotoAlt', () => {
  it('trims the description and refuses an empty one', async () => {
    await addPhotos(1);

    expect(await updatePhotoAlt(1, ' Two people ')).toMatchObject({ data: { alt: 'Two people' } });
    expect(await updatePhotoAlt(1, '  ')).toMatchObject({ success: false });
    expect(await updatePhotoAlt(9, 'Missing')).toMatchObject({ success: false });
    expect((await readEverything()).photos[0].alt).toBe('Two people');
  });
});

describe('deletePhoto', () => {
  it('refuses a photo in use, hidden or not, and names the spots', async () => {
    await addPhotos(1);
    await place('home.hero', 1);
    await place('couples.gallery', 1);
    await setPlacementVisible(2, false);
    const before = await readEverything();

    expect(await deletePhoto(1)).toEqual({
      success: false,
      error: 'This photo is still used in: Home: main photo, Couples gallery.',
      spots: ['home.hero', 'couples.gallery'],
    });
    expect(await readEverything()).toEqual(before);
  });

  it('removes the row and the file of an unused photo', async () => {
    await addPhotos(2);

    expect(await deletePhoto(1)).toMatchObject({ success: true });
    expect(await readEverything()).toMatchObject({ photos: [{ id: 2 }], files: ['images/site/2.jpg'] });
  });

  it('keeps the row when the file cannot be deleted', async () => {
    await addPhotos(1);
    del.mockRejectedValueOnce(new Error('offline'));

    expect(await deletePhoto(1)).toMatchObject({ success: false, spots: [] });
    expect(await readEverything()).toMatchObject({ photos: [{ id: 1 }], files: ['images/site/1.jpg'] });
  });
});

describe('spots', () => {
  beforeEach(() => addPhotos(4));

  it('setSinglePhoto replaces the photo and keeps the old one', async () => {
    await place('home.hero', 1);
    await setPlacementVisible(1, false);

    expect(await setSinglePhoto('home.hero', 2)).toMatchObject({
      success: true, data: { photoId: 2, isVisible: true },
    });
    expect(await photosIn('home.hero')).toEqual([2]);
    expect((await readEverything()).photos).toHaveLength(4);
  });

  it('setSinglePhoto keeps the current photo when the new one does not exist', async () => {
    await place('home.hero', 1);

    expect(await setSinglePhoto('home.hero', 9)).toMatchObject({ success: false });
    expect(await photosIn('home.hero')).toEqual([1]);
  });

  it('setSinglePhoto leaves one photo after several changes at once', async () => {
    await Promise.all([1, 2, 3, 4].map((id) => setSinglePhoto('home.hero', id)));

    expect(await photosIn('home.hero')).toHaveLength(1);
  });

  it('addToGallery adds to the end and skips photos already there', async () => {
    await place('couples.gallery', 2, 5);

    expect(await addToGallery('couples.gallery', [3, 2, 1, 3])).toMatchObject({
      success: true, data: [{ photoId: 3 }, { photoId: 1 }],
    });
    expect(await photosIn('couples.gallery')).toEqual([2, 3, 1]);
  });

  it('addToGallery adds nothing when one photo does not exist', async () => {
    expect(await addToGallery('couples.gallery', [1, 9])).toMatchObject({ success: false });
    expect(await photosIn('couples.gallery')).toEqual([]);
  });

  it('removeFromSpot keeps the photo, its file and its other spots', async () => {
    await place('couples.gallery', 1);
    await place('home.hero', 1);

    expect(await removeFromSpot(1)).toMatchObject({ success: true });
    expect(await removeFromSpot(1)).toMatchObject({ success: false });
    expect(await photosIn('couples.gallery')).toEqual([]);
    expect(await photosIn('home.hero')).toEqual([1]);
    expect(storedFiles.has('images/site/1.jpg')).toBe(true);
  });

  it('setPlacementVisible hides and shows', async () => {
    await place('couples.gallery', 1);

    expect(await setPlacementVisible(1, false)).toMatchObject({ data: { isVisible: false } });
    expect(await setPlacementVisible(1, true)).toMatchObject({ data: { isVisible: true } });
    expect(await setPlacementVisible(9, true)).toMatchObject({ success: false });
  });

  it('reorderGallery saves the order, and refuses a list that does not match', async () => {
    await place('couples.gallery', 1, 0);
    await place('couples.gallery', 2, 1);
    await place('couples.gallery', 3, 2);
    await place('families.gallery', 4);

    expect(await reorderGallery('couples.gallery', [3, 1, 2])).toMatchObject({ success: true });
    for (const ids of [[], [1, 2], [1, 2, 2], [1, 2, 4], [1, 2, 3, 4], [1, 2, 3, 3]]) {
      expect(await reorderGallery('couples.gallery', ids)).toMatchObject({ success: false });
    }
    expect(await photosIn('couples.gallery')).toEqual([3, 1, 2]);
  });

  it('refuses the wrong kind of spot, and unknown ones', async () => {
    const before = await readEverything();

    for (const spot of ['couples.gallery', 'home.heroo'] as never[]) {
      expect(await setSinglePhoto(spot, 1)).toMatchObject({ success: false });
    }
    for (const spot of ['home.hero', 'couple.gallery'] as never[]) {
      expect(await addToGallery(spot, [1])).toMatchObject({ success: false });
      expect(await reorderGallery(spot, [])).toMatchObject({ success: false });
    }
    expect(await readEverything()).toEqual(before);
  });

  it('refuses ids that are not whole numbers', async () => {
    for (const id of ['1', 1.5, -1, null, 2 ** 40] as never[]) {
      expect(await deletePhoto(id)).toMatchObject({ success: false });
      expect(await setSinglePhoto('home.hero', id)).toMatchObject({ success: false });
      expect(await addToGallery('couples.gallery', [id])).toMatchObject({ success: false });
    }
    expect((await readEverything()).photos).toHaveLength(4);
  });
});

describe('what visitors see', () => {
  it('changes with the photo of a single spot', async () => {
    await addPhotos(1);
    expect(await getSinglePhoto('home.hero')).toEqual(defaultPhoto);
    await setSinglePhoto('home.hero', 1);
    expect(await getSinglePhoto('home.hero')).toMatchObject({ alt: 'Photo 1' });
  });

  it('includes Brand Shoot only while its gallery has a visible photo', async () => {
    await addPhotos(1);
    await db.insert(bookingServices).values({
      value: 'brand-shoot', label: 'Brand Shoot', price: 20000, duration: 60,
      page: 'portraits', requiresGallery: 'portraits.brand',
    });
    const services = async () => (await getPublicServices()).map(({ label }) => label);

    expect(await services()).toEqual([]);
    await addToGallery('portraits.brand', [1]);
    expect(await services()).toEqual(['Brand Shoot']);
    await setPlacementVisible(1, false);
    expect(await services()).toEqual([]);
  });
});
