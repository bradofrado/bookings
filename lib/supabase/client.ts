import { createBrowserClient } from '@supabase/ssr';
import {
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from './constants';
export function createClient() {
  return createBrowserClient(
    SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
