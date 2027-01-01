import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

const USAGE = `Usage:
  pnpm user:set-admin <email>            Make an account an admin
  pnpm user:set-admin <email> --remove   Take the admin role away
  pnpm user:set-admin --list             Show every account that claims to be an admin`;

const PAGE_SIZE = 1000;

type AdminApi = Pick<SupabaseClient['auth']['admin'], 'listUsers' | 'updateUserById'>;

type Options = {
  api: AdminApi;
  /** Asks a yes or no question. Nothing changes unless it answers true. */
  confirm: (question: string) => Promise<boolean>;
  log: (message: string) => void;
};

async function getAllUsers(api: AdminApi): Promise<User[]> {
  const users: User[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await api.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw error;
    // Stop on an empty page, not a short one: the server may cap the page size.
    if (data.users.length === 0) return users;
    users.push(...data.users);
  }
}

function describe(user: User): string {
  return [
    user.email ?? '(no email)',
    `id ${user.id}`,
    `created ${user.created_at}`,
    `last sign-in ${user.last_sign_in_at ?? 'never'}`,
    user.email_confirmed_at ? 'email confirmed' : 'EMAIL NOT CONFIRMED',
  ].join(', ');
}

export async function listAdmins({ api, log }: Pick<Options, 'api' | 'log'>) {
  const users = await getAllUsers(api);
  let found = 0;
  for (const user of users) {
    const real = user.app_metadata?.role === 'admin';
    // The only place that may read this. It grants nothing, but shows who had
    // access before the role moved, or tried to give it to themselves.
    const claimed = user.user_metadata?.role === 'admin';
    if (!real && !claimed) continue;

    found++;
    const sources = [real && 'app_metadata', claimed && 'user_metadata'].filter(Boolean);
    log(`${real ? 'ADMIN    ' : 'NOT ADMIN'}  ${describe(user)}, role in ${sources.join(' and ')}`);
  }
  log(`${found} of ${users.length} accounts claim to be an admin. Only app_metadata gives access.`);
}

export async function setAdmin(email: string, remove: boolean, { api, confirm, log }: Options) {
  const users = await getAllUsers(api);
  const matches = users.filter(
    (user) => user.email?.toLowerCase() === email.trim().toLowerCase()
  );
  if (matches.length === 0) throw new Error(`No account has the email ${email}.`);
  if (matches.length > 1) {
    throw new Error(
      `More than one account has the email ${email}:\n${matches.map(describe).join('\n')}`
    );
  }

  const [user] = matches;
  log(`Account: ${describe(user)}`);

  if ((user.app_metadata?.role === 'admin') === !remove) {
    log(remove ? 'It is not an admin. Nothing to do.' : 'It is already an admin. Nothing to do.');
    return;
  }

  const question = remove
    ? 'Remove the admin role from this account?'
    : 'Make this account an admin?';
  if (!(await confirm(question))) {
    log('Nothing was changed.');
    return;
  }

  // Supabase merges this into app_metadata, and null deletes the key.
  const { error } = await api.updateUserById(user.id, {
    app_metadata: { role: remove ? null : 'admin' },
  });
  if (error) throw error;
  log(`${remove ? 'Removed the admin role.' : 'Done.'} Sign out and in again to see the change.`);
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
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { list: { type: 'boolean' }, remove: { type: 'boolean' } },
  });
  const valid = values.list
    ? positionals.length === 0 && !values.remove
    : positionals.length === 1;
  if (!valid) throw new Error(USAGE);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.');
  }

  const { auth } = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  console.log(`Supabase project: ${new URL(url).host}`);

  const options = { api: auth.admin, confirm: askInTerminal, log: console.log };
  if (values.list) await listAdmins(options);
  else await setAdmin(positionals[0], values.remove ?? false, options);
}

// Tests import this file, so only run when it is the script itself.
if (process.argv[1]?.endsWith('set-admin.ts')) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
