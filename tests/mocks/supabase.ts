import { AuthSessionMissingError, type User } from '@supabase/supabase-js';

export function makeUser(metadata: Partial<Pick<User, 'app_metadata' | 'user_metadata'>> = {}): User {
  return {
    id: 'user-1',
    email: 'user@example.com',
    aud: 'authenticated',
    created_at: '2030-01-01T00:00:00Z',
    app_metadata: {},
    user_metadata: {},
    ...metadata,
  };
}

export const adminUser = makeUser({ app_metadata: { role: 'admin' } });

/** Everyone who must be kept out of the admin area. */
export const notAdmins: [string, User | null][] = [
  ['signed out', null],
  ['a normal user', makeUser()],
  ['a user with user_metadata.role = admin', makeUser({ user_metadata: { role: 'admin' } })],
];

let currentUser: User | null = null;

export function signInAs(user: User | null) {
  currentUser = user;
}

/**
 * Stands in for lib/supabase/server. It only has `getUser`, so code that trusts
 * an unverified session instead fails.
 */
export async function createClient() {
  return {
    auth: {
      getUser: async () =>
        currentUser
          ? { data: { user: currentUser }, error: null }
          : { data: { user: null }, error: new AuthSessionMissingError() },
    },
  };
}
