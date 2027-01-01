import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const exchangeCodeForSession = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession } }),
}));

const site = 'https://www.comeadow.com';
const failed = `${site}/login?error=sign-in-failed`;

async function visit(query: string) {
  const response = await GET(new NextRequest(`${site}/auth/callback${query}`));
  return response.headers.get('location');
}

beforeEach(() => {
  exchangeCodeForSession.mockReset().mockResolvedValue({ error: null });
});

describe('GET /auth/callback', () => {
  it('goes home after signing in', async () => {
    expect(await visit('?code=abc')).toBe(`${site}/`);
    expect(exchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('goes to next, with its query', async () => {
    const next = encodeURIComponent('/ops?tab=bookings');
    expect(await visit(`?code=abc&next=${next}`)).toBe(
      `${site}/ops?tab=bookings`
    );
  });

  it.each(['https://evil.example', '//evil.example', '/%5Cevil.example'])(
    'does not leave the site for next=%s',
    async (next) => {
      expect(await visit(`?code=abc&next=${next}`)).toBe(`${site}/`);
    }
  );

  it('goes to /login without a code', async () => {
    expect(await visit('?error=access_denied&next=/ops')).toBe(failed);
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('goes to /login when the exchange fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    exchangeCodeForSession.mockResolvedValue({ error: new Error('expired') });
    expect(await visit('?code=abc&next=/ops')).toBe(failed);
    log.mockRestore();
  });
});
