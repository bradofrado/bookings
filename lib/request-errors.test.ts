import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hideErrorMessages, logRequestError } from './request-errors';

const write = vi.fn<(...values: unknown[]) => void>();
const original = console.error;

beforeEach(() => {
  write.mockReset();
  console.error = write;
});
afterEach(() => {
  console.error = original;
});

const secrets = ['ana@example.com', '555-0100', 'Ana Client', 'session-token'];

function failedQuery() {
  const params = 'Ana Client,ana@example.com\n    at 555-0100';
  return new Error(`Failed query: insert into "booking_requests"\nparams: ${params}`, {
    cause: Object.assign(new Error('Key (email)=(ana@example.com) already exists.'), {
      name: 'PostgresError',
      code: '23505',
      detail: 'ana@example.com',
    }),
  });
}

const log = (error: unknown) =>
  logRequestError(
    error,
    {
      path: '/contact?email=ana@example.com',
      method: 'POST',
      headers: { cookie: 'session-token' },
    },
    {
      routerKind: 'App Router',
      routePath: '/contact',
      routeType: 'action',
      revalidateReason: undefined,
    }
  );

const written = () => {
  expect(write).toHaveBeenCalledTimes(1);
  const line = String(write.mock.calls[0][0]);
  expect(line).not.toContain('\n');
  for (const secret of secrets) expect(line).not.toContain(secret);
  return JSON.parse(line);
};

describe('logRequestError', () => {
  it('writes one line with the route, the error and an ID, and nothing personal', () => {
    log(failedQuery());
    const line = written();
    expect(line).toMatchObject({
      event: 'request-failed',
      id: expect.stringMatching(/^[0-9a-f]{8}$/),
      route: '/contact',
      method: 'POST',
      type: 'action',
      error: 'PostgresError 23505',
    });
    expect(line.stack[0]).toContain('request-errors.test.ts');
  });

  it('uses the number that Next.js shows to the visitor', () => {
    log(Object.assign(failedQuery(), { digest: '1234567' }));
    expect(written().id).toBe('1234567');
  });

  it('leaves the stack out when the message was changed later', () => {
    const error = failedQuery();
    // Reading it is what fixes the old message in it.
    expect(error.stack).toContain('ana@example.com');
    error.message = 'Something else';
    log(error);
    expect(written().stack).toEqual([]);
  });

  it('copes with something that is not an error', () => {
    log('ana@example.com');
    expect(written()).toMatchObject({ error: 'Unknown error', stack: [] });
  });
});

describe('hideErrorMessages', () => {
  beforeEach(hideErrorMessages);

  it('shortens errors, and leaves everything else alone', () => {
    console.error('Failed to save:', failedQuery(), 3);
    expect(write.mock.calls).toEqual([['Failed to save:', 'PostgresError 23505', 3]]);
  });

  it('drops the copy that Next.js prints before it calls onRequestError', () => {
    class RouteModule {
      async onRequestError(error: unknown) {
        console.error(error);
        // The build gives our own function this name too.
        const hook = { onRequestError: (thrown: unknown) => log(thrown) };
        hook.onRequestError(error);
      }
    }
    void new RouteModule().onRequestError(failedQuery());
    written();
  });

  it('keeps an error that Next.js prints anywhere else', () => {
    console.error(failedQuery());
    expect(write.mock.calls).toEqual([['PostgresError 23505']]);
  });
});
