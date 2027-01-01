import { describe, expect, it } from 'vitest';
import { getSafePath } from './safe-path';

describe('getSafePath', () => {
  it.each([
    '/',
    '/ops',
    '/ops/bookings/12',
    '/ops?tab=bookings&page=2',
    '/ops#today',
    '/family%20photos',
    '/login?from=https://www.comeadow.com//a',
  ])('keeps %s', (path) => {
    expect(getSafePath(path)).toBe(path);
  });

  it.each([
    ['nothing', null],
    ['an empty value', ''],
    ['a value that is not text', ['/ops']],
    ['a path without a slash', 'ops'],
    ['a full address', 'https://evil.example'],
    ['a script address', 'javascript:alert(1)'],
    ['//host', '//evil.example'],
    ['//host after a dot segment', '/.//evil.example'],
    ['/\\host', '/\\evil.example'],
    ['\\\\host', '\\\\evil.example'],
    ['an encoded full address', 'https%3A%2F%2Fevil.example'],
    ['an encoded //host', '%2F%2Fevil.example'],
    ['a half-encoded //host', '/%2Fevil.example'],
    ['an encoded /\\host', '/%5Cevil.example'],
    ['a twice-encoded //host', '/%252Fevil.example'],
    ['a twice-encoded /\\host', '/%255cevil.example'],
    ['endless encoding', `/%${'25'.repeat(50)}2Fevil.example`],
    ['broken encoding', '/%zz'],
    ['a tab', '/\t/evil.example'],
    ['a line break', '/ops\r\nLocation: https://evil.example'],
    ['a null character', '/ops\0'],
    ['a control character in the query', '/ops?a=\n'],
    ['an encoded tab', '/%09/evil.example'],
    ['an encoded line break', '/ops%0d%0a'],
  ])('refuses %s', (_name, value) => {
    expect(getSafePath(value)).toBe('/');
  });
});
