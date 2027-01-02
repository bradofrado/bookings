/**
 * Names an error without its message, because the message of a failed query
 * holds everything that the client typed.
 */
export function describeError(error: unknown): string {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  const { name, code } = (cause ?? {}) as { name?: string; code?: string };
  return [name ?? 'Unknown error', code].filter(Boolean).join(' ');
}
