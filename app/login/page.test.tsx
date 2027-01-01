import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import LoginPage from './page';

vi.mock('@/lib/actions/auth.actions', () => ({
  signin: vi.fn(),
  signInWithGoogle: vi.fn(),
}));

const message = 'We could not sign you in. Please try again.';

async function render(searchParams: { error?: string }) {
  return renderToStaticMarkup(
    await LoginPage({ searchParams: Promise.resolve(searchParams) })
  );
}

describe('/login', () => {
  it('shows a message after a failed sign-in', async () => {
    expect(await render({ error: 'sign-in-failed' })).toContain(message);
  });

  it('never shows text from the address', async () => {
    const html = await render({ error: 'Call 555-0100' });
    expect(html).toContain(message);
    expect(html).not.toContain('555-0100');
  });

  it('shows no message on a normal visit', async () => {
    expect(await render({})).not.toContain(message);
  });
});
