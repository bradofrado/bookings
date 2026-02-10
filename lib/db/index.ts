import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

// Create postgres client with Supabase-compatible configuration
const client = postgres(process.env.POSTGRES_URL, {
  prepare: false, // Disable prepared statements for Supabase pooler compatibility
  max: 10, // Maximum connection pool size
  idle_timeout: 20, // Idle timeout in seconds
});

// Create Drizzle instance with schema for relational queries
export const db = drizzle(client, { schema });
