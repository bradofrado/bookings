import { sql } from 'drizzle-orm';
import { afterAll, beforeEach } from 'vitest';
import { getTestDatabaseUrl } from './database-url';

// Set before lib/db loads, because it connects to this address.
process.env.POSTGRES_URL = getTestDatabaseUrl();

beforeEach(async () => {
  const { db } = await import('@/lib/db');
  const tables = await db.execute<{ name: string }>(
    sql`select quote_ident(tablename) as name from pg_tables where schemaname = 'public'`
  );
  const names = tables.map((table) => table.name).join(', ');
  await db.execute(sql.raw(`truncate ${names} restart identity cascade`));
});

afterAll(async () => {
  const { db } = await import('@/lib/db');
  await db.$client.end();
});
