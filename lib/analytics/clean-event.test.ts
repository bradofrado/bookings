import { describe, expect, it } from 'vitest';
import { cleanEvent } from './clean-event';

const clean = (path: string) =>
  cleanEvent({ type: 'pageview', url: `https://www.comeadow.com${path}` })?.url.replace(
    'https://www.comeadow.com',
    ''
  );

describe('cleanEvent', () => {
  it.each(['/', '/contact', '/contact/thank-you', '/operations', '/about/ops'])(
    'counts %s',
    (path) => expect(clean(path)).toBe(path)
  );

  it.each(['/ops', '/ops?tab=photos', '/ops/new', '/login?error=x', '/signup', '/auth/callback?code=x'])(
    'does not count %s',
    (path) => expect(clean(path)).toBeUndefined()
  );

  it('keeps only the service from what follows the ?', () => {
    expect(clean('/contact?email=ana@example.com&service=couple&utm_source=x')).toBe(
      '/contact?service=couple'
    );
    expect(clean('/contact?email=ana@example.com')).toBe('/contact');
    expect(clean('/#access_token=secret')).toBe('/');
  });

  it('leaves the rest of the event alone', () => {
    expect(cleanEvent({ type: 'vital', url: 'https://a.example/?x=1', route: '/' })).toEqual({
      type: 'vital',
      url: 'https://a.example/',
      route: '/',
    });
  });
});
