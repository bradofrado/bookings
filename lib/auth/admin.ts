import 'server-only';

import { cache } from 'react';
import type { User } from '@supabase/supabase-js';
import { getCurrentUser } from '@/lib/actions/auth.actions';

// Supabase checks the user on every call, so ask only once while rendering a
// page. Outside of rendering, such as in a server action, this does not cache.
const getVerifiedUser = cache(getCurrentUser);

/**
 * The role must come from `app_metadata`, which only the server can change.
 * Signed-in users can edit their own `user_metadata`, so never trust a role there.
 */
export function isAdmin(user: User | null | undefined): user is User {
  return user?.app_metadata?.role === 'admin';
}

/**
 * Call this first in every server action and route that is only for admins, and
 * stop unless it succeeds. The failure can be returned from an action as it is:
 *
 *     const auth = await requireAdmin();
 *     if (!auth.success) return auth;
 */
export async function requireAdmin() {
  const user = await getVerifiedUser();
  if (!isAdmin(user)) {
    return { success: false as const, error: 'Not authorized' };
  }
  return { success: true as const, user };
}
