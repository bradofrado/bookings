import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPayloadFromClientToken } from '@vercel/blob/client';
import { POST } from '@/app/api/upload/route';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));

// Upload tokens are signed on this machine, so a made-up key is enough.
beforeEach(() => vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'vercel_blob_rw_store_secret'));
afterEach(() => vi.unstubAllEnvs());

function requestToken(pathname = 'images/photo.jpg') {
  return POST(
    new Request('http://localhost:3000/api/upload', {
      method: 'POST',
      body: JSON.stringify({
        type: 'blob.generate-client-token',
        payload: { pathname, multipart: false, clientPayload: null },
      }),
    })
  );
}

describe('POST /api/upload', () => {
  it.each(notAdmins)('refuses %s', async (_, user) => {
    signInAs(user);

    const response = await requestToken();

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Not authorized' });
  });

  it('gives an admin an upload token', async () => {
    signInAs(adminUser);

    const response = await requestToken();

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      clientToken: expect.stringContaining('vercel_blob_client_'),
    });
  });

  async function tokenRules(pathname: string) {
    signInAs(adminUser);
    const { clientToken } = await (await requestToken(pathname)).json();
    return getPayloadFromClientToken(clientToken);
  }

  it('lets two location photos have the same name', async () => {
    expect(await tokenRules('images/photo.jpg')).toMatchObject({
      pathname: 'images/photo.jpg',
      addRandomSuffix: true,
      allowedContentTypes: ['image/jpeg', 'image/png', 'image/gif'],
    });
  });

  it('limits originals of site photos to 40 MB', async () => {
    const rules = await tokenRules('uploads/photo.webp');

    expect(rules).toMatchObject({
      addRandomSuffix: true,
      maximumSizeInBytes: 40 * 1024 * 1024,
    });
    expect(rules.allowedContentTypes).toContain('image/webp');
    expect(rules.allowedContentTypes).not.toContain('image/gif');
  });
});
