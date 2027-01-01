import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isUploadedOriginal } from './files';

const store = 'https://store.public.blob.vercel-storage.com';

beforeEach(() => vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'vercel_blob_rw_StoRe_secret'));
afterEach(() => vi.unstubAllEnvs());

describe('isUploadedOriginal', () => {
  it('accepts uploads in this store', () => {
    expect(isUploadedOriginal(`${store}/uploads/my%20photo-x1.jpg`)).toBe(true);
  });

  it.each([
    'https://other.public.blob.vercel-storage.com/uploads/a.jpg',
    'https://store.public.blob.vercel-storage.com.example.com/uploads/a.jpg',
    'https://example.com/uploads/a.jpg',
    'http://store.public.blob.vercel-storage.com/uploads/a.jpg',
    'https://store.public.blob.vercel-storage.com:8443/uploads/a.jpg',
    'https://store.public.blob.vercel-storage.com@example.com/uploads/a.jpg',
    'https://user:pass@store.public.blob.vercel-storage.com/uploads/a.jpg',
    'http://169.254.169.254/uploads/',
    `${store}/images/site/a.jpg`,
    `${store}/uploads/../images/a.jpg`,
    `${store}/uploads/%2e%2e/images/a.jpg`,
    `${store}/uploads/..%2Fimages/a.jpg`,
    '/uploads/a.jpg',
    '',
  ])('refuses %s', (url) => {
    expect(isUploadedOriginal(url)).toBe(false);
  });

  it('refuses everything when there is no store', () => {
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '');
    expect(isUploadedOriginal(`${store}/uploads/a.jpg`)).toBe(false);
    expect(isUploadedOriginal('https://.public.blob.vercel-storage.com/uploads/a.jpg')).toBe(false);
  });
});
