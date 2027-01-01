import { describe, expect, it, vi } from 'vitest';
import { isAdmin, requireAdmin } from '@/lib/auth/admin';
import { adminUser, notAdmins, signInAs } from '@/tests/mocks/supabase';

vi.mock('@/lib/supabase/server', () => import('@/tests/mocks/supabase'));

describe('admin check', () => {
  it.each(notAdmins)('refuses %s', async (_, user) => {
    signInAs(user);

    expect(isAdmin(user)).toBe(false);
    expect(await requireAdmin()).toEqual({ success: false, error: 'Not authorized' });
  });

  it('accepts a user with app_metadata.role = admin', async () => {
    signInAs(adminUser);

    expect(isAdmin(adminUser)).toBe(true);
    expect(await requireAdmin()).toEqual({ success: true, user: adminUser });
  });
});
