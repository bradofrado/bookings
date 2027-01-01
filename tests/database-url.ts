// Matches devops/docker-compose.yml.
const DEFAULT_URL = 'postgres://postgres:password@localhost:5432/app';
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

export const TEST_DATABASE = 'bookings_test';

/**
 * Works out which database the tests use, and throws unless it is on this
 * machine. The tests delete all data, so they always use a database of their
 * own, whatever database POSTGRES_URL names.
 */
export function getTestDatabaseUrl(
  source = process.env.POSTGRES_URL || DEFAULT_URL,
  database = TEST_DATABASE
): string {
  let url: URL;
  try {
    url = new URL(source);
  } catch {
    // Leave the value out of the message, because it can hold a password.
    throw new Error('Refusing to run database tests: POSTGRES_URL is not valid.');
  }

  if (!LOCAL_HOSTS.includes(url.hostname)) {
    throw new Error(
      `Refusing to run database tests: POSTGRES_URL points to "${url.hostname}", ` +
        `but only ${LOCAL_HOSTS.join(' and ')} are allowed.`
    );
  }

  url.pathname = `/${database}`;
  url.search = '';
  url.hash = '';
  return url.toString();
}
