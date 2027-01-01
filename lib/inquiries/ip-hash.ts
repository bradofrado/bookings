import 'server-only';
import { createHmac } from 'node:crypto';
import { SUPABASE_SECRET_KEY } from '@/lib/supabase/constants';

/**
 * Stands for the network address of a visitor, so that requests from it can be
 * counted without storing it. Null when the address or the secret is missing.
 */
export function getIpHash(headers: Headers): string | null {
  // Vercel replaces this header, so visitors cannot choose their own.
  const address = headers.get('x-forwarded-for')?.split(',')[0].trim();
  if (!address || !SUPABASE_SECRET_KEY) return null;
  return createHmac('sha256', SUPABASE_SECRET_KEY)
    .update(`inquiry-ip:${address}`)
    .digest('hex');
}
