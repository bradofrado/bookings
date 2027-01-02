import { describe, expect, it } from 'vitest';
import { describeError } from './describe-error';

describe('describeError', () => {
  it('names the cause of a failed query, without the values', () => {
    const cause = Object.assign(new Error('Key (email)=(ana@example.com) already exists.'), {
      name: 'PostgresError',
      code: '23505',
    });
    const error = new Error('Failed query: insert … params: ana@example.com', { cause });
    expect(describeError(error)).toBe('PostgresError 23505');
  });

  it('names a Postgres error whose name the build has shortened', () => {
    const error = Object.assign(new Error('x'), { name: 'i', code: '23503', severity: 'ERROR' });
    expect(describeError(error)).toBe('PostgresError 23503');
  });

  it('copes with anything that can be thrown', () => {
    expect(describeError(new TypeError('ana@example.com'))).toBe('TypeError');
    expect(describeError('ana@example.com')).toBe('Unknown error');
    expect(describeError(null)).toBe('Unknown error');
  });
});
