import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/upload/route';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));

// Upload tokens are signed on this machine, so a made-up key is enough.
beforeEach(() => vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'vercel_blob_rw_store_secret'));
afterEach(() => vi.unstubAllEnvs());

function requestToken() {
  return POST(
    new Request('http://localhost:3000/api/upload', {
      method: 'POST',
      body: JSON.stringify({
        type: 'blob.generate-client-token',
        payload: { pathname: 'images/photo.jpg', multipart: false, clientPayload: null },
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
});
