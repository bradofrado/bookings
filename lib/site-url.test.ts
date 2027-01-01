import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSiteUrl } from './site-url';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', undefined);
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', undefined);
});
afterEach(() => vi.unstubAllEnvs());

describe('getSiteUrl', () => {
  describe.each(['NEXT_PUBLIC_SITE_URL', 'VERCEL_PROJECT_PRODUCTION_URL'])(
    'from %s',
    (name) => {
      it.each([
        'www.comeadow.com',
        'www.comeadow.com/',
        'https://www.comeadow.com',
        'https://www.comeadow.com/',
      ])('turns %s into a full address', (value) => {
        vi.stubEnv(name, value);
        expect(getSiteUrl()).toBe('https://www.comeadow.com');
      });
    }
  );

  it('prefers NEXT_PUBLIC_SITE_URL', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://www.comeadow.com');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'bookings.vercel.app');
    expect(getSiteUrl()).toBe('https://www.comeadow.com');
  });

  it('skips an empty NEXT_PUBLIC_SITE_URL', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'bookings.vercel.app');
    expect(getSiteUrl()).toBe('https://bookings.vercel.app');
  });

  it('keeps http:// when it is given', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:4000/');
    expect(getSiteUrl()).toBe('http://localhost:4000');
  });

  it('falls back to localhost', () => {
    expect(getSiteUrl()).toBe('http://localhost:3000');
  });
});
