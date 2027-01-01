import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { photoPlacements, photos } from '@/lib/db/schema';
import {
  defaultPhoto,
  getGallery,
  getPhotosForSpots,
  getSinglePhoto,
} from './queries';
import type { PhotoSpotKey } from './spots';

afterEach(() => vi.restoreAllMocks());

async function addPhoto(name: string, size = { width: 1200, height: 800 }) {
  const [photo] = await db
    .insert(photos)
    .values({
      url: `https://blob.example/images/site/${name}.jpg`,
      pathname: `images/site/${name}.jpg`,
      alt: name,
      ...size,
    })
    .returning();
  return photo;
}

async function place(
  spot: PhotoSpotKey,
  photo: { id: number },
  options: { displayOrder?: number; isVisible?: boolean } = {}
) {
  await db.insert(photoPlacements).values({ spot, photoId: photo.id, ...options });
}

/** The constraint that refused the query, or undefined if it went through. */
async function refusedBy(query: PromiseLike<unknown>) {
  try {
    await query;
  } catch (error) {
    return (error as { cause: { constraint_name: string } }).cause.constraint_name;
  }
}

describe('getGallery', () => {
  it('returns the visible photos in order', async () => {
    const [a, b, c, hidden] = [
      await addPhoto('a'),
      await addPhoto('b'),
      await addPhoto('c'),
      await addPhoto('hidden'),
    ];
    await place('couples.gallery', c, { displayOrder: 3 });
    await place('couples.gallery', a, { displayOrder: 1 });
    await place('couples.gallery', hidden, { displayOrder: 0, isVisible: false });
    await place('couples.gallery', b, { displayOrder: 2 });

    const gallery = await getGallery('couples.gallery');

    expect(gallery.map((photo) => photo.alt)).toEqual(['a', 'b', 'c']);
    expect(gallery[0]).toEqual({ url: a.url, alt: 'a', width: 1200, height: 800 });
  });

  it('keeps photos with the same order in the order they were added', async () => {
    const [a, b] = [await addPhoto('a'), await addPhoto('b')];
    await place('couples.gallery', b);
    await place('couples.gallery', a);

    const gallery = await getGallery('couples.gallery');

    expect(gallery.map((photo) => photo.alt)).toEqual(['b', 'a']);
  });

  it('is empty when nothing is placed or everything is hidden', async () => {
    await place('portraits.brand', await addPhoto('a'), { isVisible: false });

    expect(await getGallery('portraits.brand')).toEqual([]);
    expect(await getGallery('families.gallery')).toEqual([]);
  });
});

describe('getSinglePhoto', () => {
  it('returns the first visible photo', async () => {
    await place('home.hero', await addPhoto('later'), { displayOrder: 2 });
    await place('home.hero', await addPhoto('hidden'), { displayOrder: 0, isVisible: false });
    await place('home.hero', await addPhoto('first'), { displayOrder: 1 });

    expect(await getSinglePhoto('home.hero')).toMatchObject({ alt: 'first' });
  });

  it('returns the default photo when nothing is placed or everything is hidden', async () => {
    await place('home.hero', await addPhoto('a'), { isVisible: false });

    expect(await getSinglePhoto('home.hero')).toEqual(defaultPhoto);
    expect(await getSinglePhoto('about.portrait')).toEqual(defaultPhoto);
  });
});

describe('getPhotosForSpots', () => {
  it('loads many spots in one query', async () => {
    const [a, b] = [await addPhoto('a'), await addPhoto('b')];
    await place('home.hero', a);
    await place('about.personal', b, { displayOrder: 1 });
    await place('about.personal', a, { displayOrder: 2 });
    await place('contact.banner', b);
    const select = vi.spyOn(db, 'select');

    const result = await getPhotosForSpots([
      'home.hero',
      'home.cta',
      'about.personal',
      'portraits.brand',
    ]);

    expect(select).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      'home.hero': expect.objectContaining({ alt: 'a' }),
      'home.cta': defaultPhoto,
      'about.personal': [
        expect.objectContaining({ alt: 'b' }),
        expect.objectContaining({ alt: 'a' }),
      ],
      'portraits.brand': [],
    });
  });

  it('returns nothing for no spots', async () => {
    expect(await getPhotosForSpots([])).toEqual({});
  });
});

describe('when the database fails', () => {
  it('logs it and treats every spot as empty', async () => {
    const failure = new Error('connection lost');
    vi.spyOn(db, 'select').mockImplementation(() => {
      throw failure;
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await getSinglePhoto('home.hero')).toEqual(defaultPhoto);
    expect(await getGallery('couples.gallery')).toEqual([]);
    expect(log).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith(expect.any(String), failure);
  });
});

describe('the photo tables', () => {
  it('allow one photo in two spots', async () => {
    const photo = await addPhoto('a');
    await place('home.couples', photo);
    await place('couples.gallery', photo);

    expect(await getSinglePhoto('home.couples')).toMatchObject({ alt: 'a' });
    expect(await getGallery('couples.gallery')).toMatchObject([{ alt: 'a' }]);
  });

  it('refuse the same photo twice in one spot', async () => {
    const photo = await addPhoto('a');
    await place('couples.gallery', photo);

    expect(
      await refusedBy(place('couples.gallery', photo, { displayOrder: 1 }))
    ).toBe('photo_placements_photo_spot_unique');
  });

  it('refuse to delete a photo until it is removed from every spot', async () => {
    const photo = await addPhoto('a');
    await place('couples.gallery', photo, { isVisible: false });
    const remove = () => db.delete(photos).where(eq(photos.id, photo.id));

    expect(await refusedBy(remove())).toBe(
      'photo_placements_photo_id_photos_id_fk'
    );

    await db.delete(photoPlacements);
    expect(await refusedBy(remove())).toBeUndefined();
    expect(await db.select().from(photos)).toEqual([]);
  });

  it('refuse a second row for one file, and sizes that are not positive', async () => {
    await addPhoto('a');

    expect(await refusedBy(addPhoto('a'))).toBe('photos_url_unique');
    expect(await refusedBy(addPhoto('b', { width: 0, height: 800 }))).toBe(
      'photos_width_positive'
    );
    expect(await refusedBy(addPhoto('c', { width: 1200, height: -1 }))).toBe(
      'photos_height_positive'
    );
  });
});

// Never called. `pnpm typecheck` fails if one of these stops being an error.
export function spotTypes() {
  // @ts-expect-error misspelled
  getSinglePhoto('home.heroo');
  // @ts-expect-error misspelled
  getGallery('couple.gallery');
  // @ts-expect-error misspelled
  getPhotosForSpots(['home.hero', 'home.heroo']);
  // @ts-expect-error misspelled
  place('home.heroo', { id: 1 });
  // @ts-expect-error a gallery
  getSinglePhoto('couples.gallery');
  // @ts-expect-error a single photo
  getGallery('home.hero');
}
