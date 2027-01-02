/**
 * Names an error without its message, because the message of a failed query
 * holds everything that the client typed.
 */
export function describeError(error: unknown): string {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  const { name, code, severity } = (cause ?? {}) as {
    name?: string;
    code?: string;
    severity?: string;
  };
  // The build shortens the name of a Postgres error, which alone has a severity.
  return [severity ? 'PostgresError' : (name ?? 'Unknown error'), code].filter(Boolean).join(' ');
}
