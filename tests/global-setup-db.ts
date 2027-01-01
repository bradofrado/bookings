import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { getTestDatabaseUrl, TEST_DATABASE } from './database-url';

/** Recreates the test database and applies every migration, once per run. */
export default async function setup() {
  const testUrl = getTestDatabaseUrl();

  const options = { max: 1, onnotice: () => {} };

  const admin = postgres(getTestDatabaseUrl(undefined, 'postgres'), options);
  try {
    await admin`drop database if exists ${admin(TEST_DATABASE)} with (force)`;
    await admin`create database ${admin(TEST_DATABASE)}`;
  } finally {
    await admin.end();
  }

  const client = postgres(testUrl, options);
  try {
    await migrate(drizzle(client), { migrationsFolder: './drizzle/migrations' });
  } finally {
    await client.end();
  }
}
