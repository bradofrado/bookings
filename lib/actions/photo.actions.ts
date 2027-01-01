'use server';

import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/admin';
import { db } from '@/lib/db';
import { photoPlacements, photos } from '@/lib/db/schema';
import {
  cleanUpFiles,
  deleteFile,
  downloadOriginal,
  isUploadedOriginal,
  newPhotoPathname,
  storePhoto,
} from '@/lib/photos/files';
import { PhotoError } from '@/lib/photos/photo-error';
import { resizePhoto } from '@/lib/photos/resize-photo';
import {
  photoSpots,
  type GallerySpotKey,
  type PhotoSpotKey,
  type SingleSpotKey,
} from '@/lib/photos/spots';

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const idSchema = z.number().int().positive().max(2_147_483_647);
const idsSchema = z.array(idSchema).max(1000);
const altSchema = z
  .string({ message: 'Describe what the photo shows.' })
  .trim()
  .min(1, 'Describe what the photo shows.')
  .max(300, 'Keep the description to 300 characters or fewer.');
const singleSpotSchema = z.custom<SingleSpotKey>(
  (key) => photoSpots.some((spot) => spot.key === key && spot.kind === 'single'),
  'This is not a spot for a single photo.'
);
const gallerySpotSchema = z.custom<GallerySpotKey>(
  (key) => photoSpots.some((spot) => spot.key === key && spot.kind === 'gallery'),
  'This is not a gallery.'
);

// ─── Photos ──────────────────────────────────────────────────────────────────

/** All photos, newest first, with every place that uses each one. */
export async function listPhotos() {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  try {
    const data = await db.query.photos.findMany({
      orderBy: [desc(photos.createdAt), desc(photos.id)],
      with: {
        placements: {
          columns: { id: true, spot: true, displayOrder: true, isVisible: true },
          orderBy: [asc(photoPlacements.id)],
        },
      },
    });
    return { success: true as const, data };
  } catch (error) {
    console.error('Failed to fetch photos:', error);
    return { success: false as const, error: 'Failed to load photos' };
  }
}

/**
 * Turns an original that the browser uploaded to `uploads/` into a photo of the
 * site. The original is gone afterwards, whether this succeeds or not.
 */
export async function createPhoto(input: { url: string; alt: string }) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  // Comes before everything else: nothing may fetch or delete another address.
  const original = z.object({ url: z.string().refine(isUploadedOriginal) }).safeParse(input);
  if (!original.success) {
    return { success: false as const, error: 'This file was not uploaded to this site.' };
  }
  const { url: originalUrl } = original.data;
  const pathname = newPhotoPathname();

  const result = await save('Failed to save the photo. Please upload it again.', async () => {
    const alt = parse(altSchema, input.alt);
    const { data, width, height } = await resizePhoto(await downloadOriginal(originalUrl));
    const url = await storePhoto(pathname, data);

    return db.transaction(async (tx) => {
      const [photo] = await tx
        .insert(photos)
        .values({ url, pathname, alt, width, height })
        .returning();
      // If this fails, the row is not added either.
      await deleteFile(originalUrl);
      return photo;
    });
  });
  if (!result.success) await cleanUpFiles([originalUrl, pathname]);
  return result;
}

/**
 * Deletes an original that was uploaded but never saved. It may still hold the
 * GPS location, so it must not stay in the store.
 */
export async function discardUpload(url: string) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  const original = z.string().refine(isUploadedOriginal).safeParse(url);
  if (!original.success) {
    return { success: false as const, error: 'This file was not uploaded to this site.' };
  }
  await cleanUpFiles([original.data]);
  return { success: true as const };
}

export async function updatePhotoAlt(id: number, alt: string) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return save('Failed to update the description', async () => {
    const [photo] = await db
      .update(photos)
      .set({ alt: parse(altSchema, alt), updatedAt: new Date() })
      .where(eq(photos.id, parse(idSchema, id)))
      .returning();
    if (!photo) throw new PhotoError('This photo no longer exists.');
    return photo;
  });
}

/** Refuses when the photo is used anywhere, and returns the keys of those spots. */
export async function deletePhoto(id: number) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  let usedIn: PhotoSpotKey[] = [];
  const result = await save('Failed to delete the photo', async () => {
    const photoId = parse(idSchema, id);
    await db.transaction(async (tx) => {
      // The lock keeps the photo from being placed somewhere in the meantime.
      const [photo] = await tx.select().from(photos).where(eq(photos.id, photoId)).for('update');
      if (!photo) throw new PhotoError('This photo no longer exists.');

      const placements = await tx
        .select({ spot: photoPlacements.spot })
        .from(photoPlacements)
        .where(eq(photoPlacements.photoId, photoId))
        .orderBy(asc(photoPlacements.id));
      if (placements.length > 0) {
        usedIn = placements.map(({ spot }) => spot);
        throw new PhotoError(`This photo is still used in: ${usedIn.map(spotLabel).join(', ')}.`);
      }

      await tx.delete(photos).where(eq(photos.id, photoId));
      // If this fails, the row comes back, so the admin can try again.
      await deleteFile(photo.pathname);
    });
  });
  return result.success ? result : { ...result, spots: usedIn };
}

// ─── Spots ───────────────────────────────────────────────────────────────────

/** Swaps the photo in a single spot. The new photo is visible. */
export async function setSinglePhoto(spot: SingleSpotKey, photoId: number) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return save('Failed to change the photo', async () => {
    const key = parse(singleSpotSchema, spot);
    const id = parse(idSchema, photoId);
    return db.transaction(async (tx) => {
      await lockSpot(tx, key);
      await checkPhotosExist(tx, [id]);
      await tx.delete(photoPlacements).where(eq(photoPlacements.spot, key));
      const [placement] = await tx
        .insert(photoPlacements)
        .values({ spot: key, photoId: id })
        .returning();
      return placement;
    });
  });
}

/** Adds photos to the end, and returns the new placements. */
export async function addToGallery(spot: GallerySpotKey, photoIds: number[]) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return save('Failed to add the photos', async () => {
    const key = parse(gallerySpotSchema, spot);
    const ids = [...new Set(parse(idsSchema, photoIds))];
    return db.transaction(async (tx) => {
      await lockSpot(tx, key);
      await checkPhotosExist(tx, ids);
      const placed = await tx
        .select({
          photoId: photoPlacements.photoId,
          displayOrder: photoPlacements.displayOrder,
        })
        .from(photoPlacements)
        .where(eq(photoPlacements.spot, key));

      const added = ids.filter((id) => !placed.some(({ photoId }) => photoId === id));
      if (added.length === 0) return [];
      const first = Math.max(-1, ...placed.map(({ displayOrder }) => displayOrder)) + 1;
      return tx
        .insert(photoPlacements)
        .values(
          added.map((photoId, index) => ({ spot: key, photoId, displayOrder: first + index }))
        )
        .returning();
    });
  });
}

/** Takes a photo off a spot. The photo itself stays. */
export async function removeFromSpot(placementId: number) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return save('Failed to remove the photo', async () => {
    const [placement] = await db
      .delete(photoPlacements)
      .where(eq(photoPlacements.id, parse(idSchema, placementId)))
      .returning();
    if (!placement) throw new PhotoError('This photo is no longer in this spot.');
    return placement;
  });
}

export async function setPlacementVisible(placementId: number, visible: boolean) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return save('Failed to show or hide the photo', async () => {
    const [placement] = await db
      .update(photoPlacements)
      .set({ isVisible: parse(z.boolean(), visible), updatedAt: new Date() })
      .where(eq(photoPlacements.id, parse(idSchema, placementId)))
      .returning();
    if (!placement) throw new PhotoError('This photo is no longer in this spot.');
    return placement;
  });
}

/** `placementIds` must hold every placement in the gallery once, hidden ones too. */
export async function reorderGallery(spot: GallerySpotKey, placementIds: number[]) {
  const auth = await requireAdmin();
  if (!auth.success) return auth;

  return save('Failed to save the new order', async () => {
    const key = parse(gallerySpotSchema, spot);
    const ids = parse(idsSchema, placementIds);
    await db.transaction(async (tx) => {
      await lockSpot(tx, key);
      const placements = await tx
        .select({ id: photoPlacements.id })
        .from(photoPlacements)
        .where(eq(photoPlacements.spot, key));
      const matches =
        ids.length === placements.length &&
        placements.every((placement) => ids.includes(placement.id));
      if (!matches) {
        throw new PhotoError('This gallery has changed. Reload the page and try again.');
      }

      for (const [displayOrder, id] of ids.entries()) {
        await tx
          .update(photoPlacements)
          .set({ displayOrder, updatedAt: new Date() })
          .where(eq(photoPlacements.id, id));
      }
    });
  });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Runs a change and refreshes the public pages. The admin sees the message of a
 * PhotoError, and `failure` for anything else.
 */
async function save<T>(failure: string, change: () => Promise<T>) {
  let data: T;
  try {
    data = await change();
  } catch (error) {
    if (error instanceof PhotoError) {
      return { success: false as const, error: error.message };
    }
    console.error(`${failure}:`, error);
    return { success: false as const, error: failure };
  }
  revalidatePath('/', 'layout');
  return { success: true as const, data };
}

function parse<T>(schema: z.ZodType<T, z.ZodTypeDef, unknown>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new PhotoError(result.error.issues[0].message);
  return result.data;
}

function spotLabel(key: PhotoSpotKey) {
  return photoSpots.find((spot) => spot.key === key)?.label ?? key;
}

/** Makes changes to one spot wait for each other, until the transaction ends. */
async function lockSpot(tx: Transaction, spot: PhotoSpotKey) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`photo spot ${spot}`}))`);
}

async function checkPhotosExist(tx: Transaction, ids: number[]) {
  if (ids.length === 0) return;
  const found = await tx
    .select({ id: photos.id })
    .from(photos)
    .where(inArray(photos.id, ids))
    .for('key share');
  if (found.length !== ids.length) throw new PhotoError('This photo no longer exists.');
}
