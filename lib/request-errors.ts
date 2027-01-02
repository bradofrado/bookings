import type { Instrumentation } from 'next';
import { describeError } from './describe-error';

const MAX_STACK_LINES = 5;

/** `hideErrorMessages` replaces it with the real one, so that it never drops our own line. */
let write = (line: string) => console.error(line);

/** Where in the code it happened. The message is cut out, because it can hold personal details. */
function getStack(error: unknown): string[] {
  if (!(error instanceof Error) || !error.stack) return [];
  const start = error.stack.indexOf(error.message);
  // The message was changed after the stack was made, so the old one is still in there.
  if (start === -1) return [];
  return error.stack
    .slice(start + error.message.length)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('at '))
    .slice(0, MAX_STACK_LINES);
}

/** The number that Next.js shows to the visitor as "Digest", when there is one. */
function getId(error: unknown): string {
  const { digest } = (error ?? {}) as { digest?: unknown };
  return typeof digest === 'string' ? digest : crypto.randomUUID().slice(0, 8);
}

/**
 * Writes one line of JSON for a request that failed. It leaves out the message,
 * the headers and the full address, because they can hold personal details.
 */
export const logRequestError: Instrumentation.onRequestError = (error, request, context) => {
  write(
    JSON.stringify({
      event: 'request-failed',
      id: getId(error),
      route: context.routePath,
      method: request.method,
      type: context.routeType,
      error: describeError(error),
      stack: getStack(error),
    })
  );
};

/**
 * Next.js prints every failed request itself, with the whole message, and has no
 * setting to stop it. This drops that copy, because `logRequestError` writes its
 * own, and keeps the message of any other error out of the log.
 */
export function hideErrorMessages() {
  const original = console.error;
  write = original;
  console.error = (...values: unknown[]) => {
    // The method of Next.js that prints the error and then calls `onRequestError`.
    // If it is ever renamed, the log gets a second line, still without the message.
    if (new Error().stack?.includes('.onRequestError ')) return;

    original(...values.map((value) => (value instanceof Error ? describeError(value) : value)));
  };
}
