// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { OldLinks } from './old-links';

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
});

it.each([
  ['#booking', '/contact'],
  ['#gallery', '/portfolio'],
  ['#services', '/pricing'],
])('sends /%s to %s in place of the old address', (hash, page) => {
  window.history.replaceState(null, '', `/${hash}`);
  render(<OldLinks />);
  expect(router.replace.mock.calls).toEqual([[page]]);
  expect(router.push).not.toHaveBeenCalled();
});

it.each(['/', '/#', '/#something-else', '/#constructor'])('stays on %s', (address) => {
  window.history.replaceState(null, '', address);
  render(<OldLinks />);
  expect(router.replace).not.toHaveBeenCalled();
});

it('follows an old link that is opened while the home page shows', () => {
  render(<OldLinks />);
  window.history.replaceState(null, '', '/#booking');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expect(router.replace.mock.calls).toEqual([['/contact']]);
});
