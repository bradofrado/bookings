import { vi } from 'vitest';

/** The address of the store that `BLOB_READ_WRITE_TOKEN` names in the tests. */
export const storeUrl = 'https://store.public.blob.vercel-storage.com';
export const storeToken = 'vercel_blob_rw_store_secret';

/** Every file in the made-up store, by path. Empty it before each test. */
export const storedFiles = new Map<string, Buffer>();

const toPathname = (urlOrPathname: string) => urlOrPathname.replace(`${storeUrl}/`, '');

/** Stand in for @vercel/blob and for downloads from the store. */
export const put = vi.fn(async (pathname: string, data: Buffer) => {
  storedFiles.set(pathname, data);
  return { url: `${storeUrl}/${pathname}`, pathname };
});

export const del = vi.fn(async (urlOrPathname: string) => {
  storedFiles.delete(toPathname(urlOrPathname));
});

export const fetchFile = vi.fn(async (url: string) => {
  const file = storedFiles.get(toPathname(url));
  return file ? new Response(new Uint8Array(file)) : new Response(null, { status: 404 });
});
