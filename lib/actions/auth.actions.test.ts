import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signin, signInWithGoogle } from './auth.actions';

const auth = vi.hoisted(() => ({
  signInWithOAuth: vi.fn(),
  signInWithPassword: vi.fn(),
}));
const redirect = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth }),
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://www.comeadow.com');
});
afterEach(() => vi.unstubAllEnvs());

describe('signInWithGoogle', () => {
  const google = 'https://project.supabase.co/auth/v1/authorize';

  async function returnAddress(redirectTo?: string) {
    auth.signInWithOAuth.mockResolvedValue({ data: { url: google }, error: null });
    await signInWithGoogle(redirectTo);
    expect(redirect).toHaveBeenCalledWith(google);
    return auth.signInWithOAuth.mock.calls[0][0].options.redirectTo;
  }

  it.each([undefined, '/', 'https://evil.example', '//evil.example'])(
    'returns to the plain callback for %s',
    async (redirectTo) => {
      expect(await returnAddress(redirectTo)).toBe(
        'https://www.comeadow.com/auth/callback'
      );
    }
  );

  it('passes a path on this site as next', async () => {
    const address = new URL(await returnAddress('/ops?tab=a&page=2'));
    expect(address.origin + address.pathname).toBe(
      'https://www.comeadow.com/auth/callback'
    );
    expect([...address.searchParams]).toEqual([['next', '/ops?tab=a&page=2']]);
  });
});

describe('signin', () => {
  const formData = new FormData();
  formData.set('email', 'kylie@example.com');
  formData.set('password', 'secret');

  it('goes home after signing in', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await signin(formData);
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'kylie@example.com',
      password: 'secret',
    });
    expect(redirect).toHaveBeenCalledWith('/');
  });

  it('returns the message when it fails', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Wrong' } });
    expect(await signin(formData)).toEqual({ success: false, error: 'Wrong' });
    expect(redirect).not.toHaveBeenCalled();
  });
});
