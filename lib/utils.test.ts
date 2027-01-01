import { describe, expect, it } from 'vitest';
import { formatPrice } from '@/lib/utils';

describe('formatPrice', () => {
  it.each([
    [0, '$0'],
    [10000, '$100'],
    [15000, '$150'],
    [123456700, '$1234567'],
  ])('formats %i cents as %s', (cents, expected) => {
    expect(formatPrice(cents)).toBe(expected);
  });

  it('rounds to whole dollars', () => {
    expect(formatPrice(14949)).toBe('$149');
    expect(formatPrice(14951)).toBe('$150');
  });
});
