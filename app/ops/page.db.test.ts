import { beforeEach, describe, expect, it, vi } from 'vitest';
import OpsPage from '@/app/ops/page';
import { listImages } from '@/lib/blob/upload';
import { db } from '@/lib/db';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));
vi.mock('@/lib/blob/upload', () => ({ listImages: vi.fn(async () => ({ blobs: [] })) }));
// The real one throws too, which is what stops the page.
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect to ${path}`);
  },
}));

const query = vi.spyOn(db.$client, 'unsafe');

beforeEach(() => {
  query.mockClear();
  vi.mocked(listImages).mockClear();
});

describe('/ops', () => {
  it.each(notAdmins)('redirects %s before loading anything', async (_, user) => {
    signInAs(user);

    await expect(OpsPage()).rejects.toThrow('redirect to /');

    expect(query).not.toHaveBeenCalled();
    expect(listImages).not.toHaveBeenCalled();
  });

  it('opens for an admin', async () => {
    signInAs(adminUser);

    expect(await OpsPage()).toBeTruthy();
    expect(query).toHaveBeenCalled();
  });
});
