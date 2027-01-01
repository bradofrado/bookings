import type { User } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { listAdmins, setAdmin } from '@/scripts/set-admin';
import { makeUser } from '@/tests/mocks/supabase';

const normal = { ...makeUser(), id: 'normal', email: 'normal@example.com' };
const claimed = {
  ...makeUser({ user_metadata: { role: 'admin' } }), id: 'claimed', email: 'claimed@example.com',
};
const admin = {
  ...makeUser({ app_metadata: { role: 'admin' } }), id: 'admin', email: 'admin@example.com',
};

/** One account per page, so that every test also covers reading more pages. */
function setup(users: User[], answer = true) {
  const lines: string[] = [];
  const api = {
    listUsers: vi.fn(async ({ page = 1 } = {}) => ({
      data: { users: users.slice(page - 1, page), aud: '', nextPage: null, lastPage: 0, total: 0 },
      error: null,
    })),
    updateUserById: vi.fn(async () => ({ data: { user: normal }, error: null })),
  };
  const confirm = vi.fn(async () => answer);
  return { api, confirm, lines, log: (line: string) => void lines.push(line) };
}

describe('set-admin', () => {
  it('lists accounts that claim to be an admin in either place', async () => {
    const options = setup([normal, claimed, admin]);

    await listAdmins(options);

    expect(options.lines).toEqual([
      expect.stringMatching(/^NOT ADMIN .*claimed@example\.com.*role in user_metadata$/),
      expect.stringMatching(/^ADMIN .*admin@example\.com.*role in app_metadata$/),
      expect.stringContaining('2 of 3 accounts'),
    ]);
    expect(options.api.updateUserById).not.toHaveBeenCalled();
  });

  it.each([
    ['grants', normal, false, 'admin'],
    ['grants to an account that only claimed', claimed, false, 'admin'],
    ['removes', admin, true, null],
  ] as const)('%s the role after naming the account and asking', async (_, user, remove, role) => {
    const options = setup([normal, claimed, admin]);
    options.confirm.mockImplementation(async () => {
      expect(options.lines.join()).toContain(user.email);
      expect(options.api.updateUserById).not.toHaveBeenCalled();
      return true;
    });

    await setAdmin(user.email.toUpperCase(), remove, options);

    expect(options.api.updateUserById).toHaveBeenCalledExactlyOnceWith(user.id, {
      app_metadata: { role },
    });
  });

  it('changes nothing when the answer is no', async () => {
    const options = setup([normal], false);

    await setAdmin(normal.email, false, options);

    expect(options.confirm).toHaveBeenCalledOnce();
    expect(options.api.updateUserById).not.toHaveBeenCalled();
  });

  it('does not ask when there is nothing to change', async () => {
    const options = setup([normal, admin]);

    await setAdmin(admin.email, false, options);
    await setAdmin(normal.email, true, options);

    expect(options.confirm).not.toHaveBeenCalled();
  });

  it('stops when no account, or more than one, has the email', async () => {
    const options = setup([normal, { ...normal, id: 'other' }]);

    await expect(setAdmin('nobody@example.com', false, options)).rejects.toThrow('No account');
    await expect(setAdmin(normal.email, false, options)).rejects.toThrow('More than one');
    expect(options.api.updateUserById).not.toHaveBeenCalled();
  });
});
