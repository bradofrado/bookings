const FALLBACK = '/';
const MAX_DECODES = 5;

// A backslash counts as a slash in browsers, and two slashes can start a host.
const UNSAFE_PATH = /\\|\/\/|\p{Cc}/u;
const CONTROL_CHARACTER = /\p{Cc}/u;

/**
 * Returns `value` if it is a path on this site, such as `/ops?tab=bookings`,
 * and `/` if it could lead anywhere else. Use it before redirecting to an
 * address that came from a visitor.
 */
export function getSafePath(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    CONTROL_CHARACTER.test(value)
  ) {
    return FALLBACK;
  }

  // Only the path can change the host. A query may contain a full address.
  let path = value.split(/[?#]/, 1)[0];

  // Decode until nothing changes, to find slashes that were encoded twice.
  for (let i = 0; i < MAX_DECODES; i++) {
    if (UNSAFE_PATH.test(path)) return FALLBACK;

    let decoded: string;
    try {
      decoded = decodeURIComponent(path);
    } catch {
      return FALLBACK;
    }
    if (decoded === path) return value;
    path = decoded;
  }

  return FALLBACK;
}
