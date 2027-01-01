import 'server-only';
import { randomUUID } from 'node:crypto';
import { del, put } from '@vercel/blob';
import { MAX_PHOTO_BYTES, MAX_PHOTO_MB, UPLOADS_FOLDER } from './limits';
import { PhotoError } from './photo-error';

/**
 * True for a file under `uploads/` in this project's own Blob store. The server
 * fetches and deletes the address, so it must never accept any other.
 */
export function isUploadedOriginal(address: string): boolean {
  // The token is vercel_blob_rw_<store id>_<secret>, and the store id is also the
  // first part of the host.
  const storeId = process.env.BLOB_READ_WRITE_TOKEN?.split('_')[3];
  if (!storeId || !URL.canParse(address)) return false;

  const url = new URL(address);
  return (
    url.origin === `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com` &&
    !url.username &&
    !url.password &&
    url.pathname.startsWith(`/${UPLOADS_FOLDER}`) &&
    // An encoded slash could lead out of the folder, as in /uploads/..%2Fimages.
    !/%2f|%5c/i.test(url.pathname)
  );
}

/** Downloads an original, and stops as soon as it turns out to be too large. */
export async function downloadOriginal(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok || !response.body) {
    throw new Error(`Blob answered ${response.status}`);
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  // Node can loop over the body, but the DOM types do not know that.
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > MAX_PHOTO_BYTES) {
      throw new PhotoError(`This photo is larger than ${MAX_PHOTO_MB} MB.`);
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * The name is chosen before the upload, so the file can be cleaned up even when
 * the upload fails without saying whether anything was stored.
 */
export function newPhotoPathname() {
  return `images/site/photo-${randomUUID()}.jpg`;
}

export async function storePhoto(pathname: string, data: Buffer) {
  const blob = await put(pathname, data, {
    access: 'public',
    contentType: 'image/jpeg',
  });
  return blob.url;
}

export async function deleteFile(urlOrPathname: string) {
  await del(urlOrPathname);
}

/** Deletes what a failed upload left behind. Never throws. */
export async function cleanUpFiles(files: string[]) {
  const results = await Promise.allSettled(files.map(deleteFile));
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(`Failed to clean up ${files[index]}:`, result.reason);
    }
  });
}
