import { describe, expect, it } from 'vitest';
import { getTestDatabaseUrl } from './database-url';

describe('getTestDatabaseUrl', () => {
  it.each(['localhost', '127.0.0.1'])(
    'swaps in the test database on %s',
    (host) => {
      expect(
        getTestDatabaseUrl(`postgres://user:pass@${host}:5433/app?sslmode=off`)
      ).toBe(`postgres://user:pass@${host}:5433/bookings_test`);
    }
  );

  it.each([
    'postgres://user:secret@db.example.com:5432/postgres',
    'postgres://user:secret@localhost.example.com/postgres',
    'postgres://user:secret@localhost,db.example.com/postgres',
    'postgres://localhost:secret@db.example.com/localhost',
    'postgres:///postgres',
    'not a url',
  ])('refuses %s', (url) => {
    expect(() => getTestDatabaseUrl(url)).toThrow(
      'Refusing to run database tests'
    );
  });

  it('keeps the password out of the error', () => {
    expect(() =>
      getTestDatabaseUrl('postgres://user:secret@db.example.com/postgres')
    ).toThrow(/^(?!.*secret)/);
  });
});
