import { sql } from 'drizzle-orm';
import type { db } from '@/lib/db';
import type { PhotoSpotKey } from './spots';

// Scripts use this file too, so it must not import 'server-only'.

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Makes changes to one spot wait for each other, until the transaction ends. */
export async function lockSpot(tx: Transaction, spot: PhotoSpotKey) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`photo spot ${spot}`}))`);
}
