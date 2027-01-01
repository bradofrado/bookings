import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { put } from '@vercel/blob';
import { eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { photoPlacements, photos } from '@/lib/db/schema';
import { lockSpot } from '@/lib/photos/lock-spot';
import { resizePhoto } from '@/lib/photos/resize-photo';
import { photoSpots, type PhotoSpotKey } from '@/lib/photos/spots';

const USAGE = `Usage:
  pnpm photos:import           Show what would happen, without changing anything
  pnpm photos:import --apply   Upload the photos and fill the empty spots`;

/** The files in assets/images, and what each one shows. */
export const sitePhotos = {
  'arkell-2': {
    file: 'arkell-2.jpeg',
    alt: 'A girl with long wavy hair stands on a dry hillside in a denim vest and a long green skirt',
  },
  'arkell-3': {
    file: 'arkell-3.jpeg',
    alt: 'A young woman with long red hair smiles beside an evergreen tree in a cream sweater',
  },
  barney: {
    file: 'barney.jpeg',
    alt: 'Two graduates in navy caps and gowns stand together in front of a Brigham Young University sign',
  },
  'ellis-1': {
    file: 'ellis-1.JPG',
    alt: 'A couple walks hand in hand along the shore of a mountain lake',
  },
  'ellis-3': {
    file: 'ellis-3.jpeg',
    alt: 'A couple kisses beside a mountain lake, in black and white',
  },
  'ellis-4': {
    file: 'ellis-4.jpeg',
    alt: 'A couple holds each other and looks into each other’s eyes, with a lake and mountains behind them',
  },
  'ellis-5': {
    file: 'ellis-5.jpeg',
    alt: 'A couple kisses at the edge of a lake below a snowy mountain',
  },
  'ellis-7': {
    file: 'ellis-7.jpeg',
    alt: 'A woman laughs and holds a man’s face in her hands beside a mountain lake',
  },
  family: {
    file: 'family.jpeg',
    alt: 'A large family with young children and babies stands in a grassy field in front of snowy mountains',
  },
  'gallery-1': {
    file: 'gallery-1.jpeg',
    alt: 'A girl in a white dress smiles in a field of tall sunflowers at sunset',
  },
  'gallery-2': {
    file: 'gallery-2.jpeg',
    alt: 'Two parents crouch in a sunny meadow with a laughing baby and a small child',
  },
  'gallery-3': {
    file: 'gallery-3.jpeg',
    alt: 'A woman in a floral dress swirls a yellow, blue and red flag beside a flower bed',
  },
  'gallery-4': {
    file: 'gallery-4.jpeg',
    alt: 'A young woman in a yellow blouse looks back over her shoulder on a path lined with greenery',
  },
  'gallery-5': {
    file: 'gallery-5.jpeg',
    alt: 'Two smiling boys sit in tall grass and white wildflowers with a toddler between them',
  },
  'gallery-6': {
    file: 'gallery-6.jpeg',
    alt: 'A large family stands close together in a golden meadow with hills behind them',
  },
  hero: {
    file: 'hero.jpg',
    alt: 'Two parents sit in a green field and look down at the baby in their arms',
  },
  'kylie-1': {
    file: 'kylie-1.jpeg',
    alt: 'A woman with long blonde hair stands beside a potted olive tree with a camera in her hand',
  },
  'kylie-2': {
    file: 'kylie-2.JPG',
    alt: 'A woman laughs and winks while holding up a camera, in black and white',
  },
  'truscott-2': {
    file: 'truscott-2.jpeg',
    alt: 'A woman in white holds a baby in a floral outfit and smiles at her in an open field',
  },
  truscott: {
    file: 'truscott.jpeg',
    alt: 'A man lifts a smiling baby into the air while a woman watches',
  },
} satisfies Record<string, { file: string; alt: string }>;

export type PhotoName = keyof typeof sitePhotos;

/** Which photos fill each spot, in order. `portraits.brand` stays empty on purpose. */
export const spotPhotos: Record<Exclude<PhotoSpotKey, 'portraits.brand'>, PhotoName[]> = {
  'home.hero': ['hero'],
  'home.intro': ['kylie-1'],
  'home.style-1': ['ellis-3'],
  'home.style-2': ['arkell-3'],
  'home.couples': ['ellis-4'],
  'home.families': ['gallery-2'],
  'home.portraits': ['gallery-4'],
  'home.cta': ['gallery-6'],
  'portfolio.banner': ['ellis-7'],
  'portfolio.couples': ['ellis-5'],
  'portfolio.families': ['gallery-5'],
  'portfolio.portraits': ['arkell-2'],
  'couples.gallery': ['ellis-4', 'ellis-7', 'ellis-3', 'ellis-1', 'ellis-5'],
  'families.gallery': [
    'gallery-2', 'truscott', 'gallery-6', 'hero', 'gallery-5', 'truscott-2', 'family',
  ],
  'portraits.individuals': ['arkell-2', 'gallery-4', 'arkell-3', 'gallery-1', 'gallery-3'],
  'portraits.graduates': ['barney'],
  'pricing.banner': ['family'],
  'pricing.couples': ['ellis-1'],
  'pricing.families': ['truscott-2'],
  'pricing.portraits': ['arkell-3'],
  'pricing.cta': ['gallery-6'],
  'about.banner': ['truscott'],
  'about.portrait': ['kylie-1'],
  'about.personal': ['kylie-2'],
  'contact.banner': ['gallery-4'],
};

type Options = {
  apply: boolean;
  /** Asks a yes or no question. Nothing changes unless it answers true. */
  confirm: (question: string) => Promise<boolean>;
  log: (message: string) => void;
  readOriginal?: (file: string) => Promise<Buffer>;
};

// Fixed, so a second run finds the photos of the first.
const pathnameOf = (name: PhotoName) => `images/site/import/${name}.jpg`;

const readAsset = (file: string) => readFile(join(process.cwd(), 'assets/images', file));

export async function importSitePhotos({
  apply, confirm, log, readOriginal = readAsset,
}: Options) {
  log(`Database: ${describeDatabase()}`);
  log(`Blob store: ${describeBlobStore()}\n`);

  const placed = await db.selectDistinct({ spot: photoPlacements.spot }).from(photoPlacements);
  const filled = new Set(placed.map(({ spot }) => spot));
  const toFill: { spot: PhotoSpotKey; names: PhotoName[] }[] = [];
  for (const { key } of photoSpots) {
    if (key === 'portraits.brand') continue;
    if (filled.has(key)) {
      log(`Keep    ${key}, because it already has a photo`);
    } else {
      log(`Fill    ${key}: ${spotPhotos[key].join(', ')}`);
      toFill.push({ spot: key, names: spotPhotos[key] });
    }
  }

  // Only what the empty spots need, so a photo that was deleted in /ops stays away.
  const names = [...new Set(toFill.flatMap((spot) => spot.names))];
  const photoIds = await findImported(names);
  const toUpload = names.filter((name) => !photoIds.has(name));
  for (const name of toUpload) log(`Upload  ${sitePhotos[name].file} to ${pathnameOf(name)}`);

  if (toFill.length === 0) {
    log('\nEvery spot already has a photo. Nothing to do.');
    return;
  }
  const summary = `upload ${toUpload.length} photos and fill ${toFill.length} spots`;
  if (!apply) {
    log(`\nThis would ${summary}. Nothing was changed. Add --apply to do it.`);
    return;
  }
  if (toUpload.length > 0 && !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('Set BLOB_READ_WRITE_TOKEN to upload photos.');
  }
  if (!(await confirm(`\nReady to ${summary}.`))) {
    log('Nothing was changed.');
    return;
  }

  for (const name of toUpload) {
    photoIds.set(name, await uploadPhoto(name, readOriginal));
    log(`Uploaded ${name}`);
  }
  for (const { spot, names } of toFill) {
    const added = await fillSpot(spot, names.map((name) => photoIds.get(name)!));
    log(added ? `Filled ${spot}` : `Kept ${spot}, because it got a photo in the meantime`);
  }
  log('\nDone.');
}

/** The ids of the photos that an earlier run imported. */
async function findImported(names: PhotoName[]) {
  const rows = await db
    .select({ id: photos.id, pathname: photos.pathname })
    .from(photos)
    .where(inArray(photos.pathname, names.map(pathnameOf)));

  const ids = new Map<PhotoName, number>();
  for (const name of names) {
    const row = rows.find(({ pathname }) => pathname === pathnameOf(name));
    if (row) ids.set(name, row.id);
  }
  return ids;
}

async function uploadPhoto(name: PhotoName, readOriginal: (file: string) => Promise<Buffer>) {
  const { file, alt } = sitePhotos[name];
  const pathname = pathnameOf(name);
  const { data, width, height } = await resizePhoto(await readOriginal(file));
  const { url } = await put(pathname, data, {
    access: 'public',
    contentType: 'image/jpeg',
    // The file is there without a row when an earlier run stopped halfway.
    allowOverwrite: true,
  });
  const [photo] = await db
    .insert(photos)
    .values({ url, pathname, alt, width, height })
    .returning({ id: photos.id });
  return photo.id;
}

/** Places all photos or none. Returns false when the spot is no longer empty. */
async function fillSpot(spot: PhotoSpotKey, ids: number[]) {
  return db.transaction(async (tx) => {
    await lockSpot(tx, spot);
    const [existing] = await tx
      .select({ id: photoPlacements.id })
      .from(photoPlacements)
      .where(eq(photoPlacements.spot, spot))
      .limit(1);
    if (existing) return false;

    await tx
      .insert(photoPlacements)
      .values(ids.map((photoId, displayOrder) => ({ spot, photoId, displayOrder })));
    return true;
  });
}

/** Names the user as well, because Supabase projects can share a host. No password. */
function describeDatabase() {
  const { username, host, pathname } = new URL(process.env.POSTGRES_URL!);
  return `${host}${pathname} (user ${username})`;
}

function describeBlobStore() {
  // The token is vercel_blob_rw_<store id>_<secret>.
  const storeId = process.env.BLOB_READ_WRITE_TOKEN?.split('_')[3];
  return storeId
    ? `${storeId.toLowerCase()}.public.blob.vercel-storage.com`
    : 'none, because BLOB_READ_WRITE_TOKEN is not set';
}

async function askInTerminal(question: string): Promise<boolean> {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await terminal.question(`${question} Type "yes" to continue: `);
    return answer.trim().toLowerCase() === 'yes';
  } finally {
    terminal.close();
  }
}

async function main() {
  let apply: boolean;
  try {
    const { values } = parseArgs({ options: { apply: { type: 'boolean' } } });
    apply = values.apply ?? false;
  } catch {
    throw new Error(USAGE);
  }
  await importSitePhotos({ apply, confirm: askInTerminal, log: console.log });
}

// Tests import this file, so only run when it is the script itself.
if (process.argv[1]?.endsWith('import-site-photos.ts')) {
  main()
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    })
    .finally(() => db.$client.end());
}
