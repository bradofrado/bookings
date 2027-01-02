/** Pages that are not counted: the admin area, and everything about accounts. */
const NOT_COUNTED = ['ops', 'login', 'signup', 'auth'];

/** All that may follow the `?`. It is the session that a link to /contact chose. */
const KEPT_PARAMETER = 'service';

/**
 * Decides what Vercel may learn about a visit, for `beforeSend` of Web Analytics
 * and Speed Insights. Null means that nothing is sent.
 */
export function cleanEvent<E extends { url: string }>(event: E): E | null {
  const url = new URL(event.url);
  if (NOT_COUNTED.includes(url.pathname.split('/')[1])) return null;

  const kept = url.searchParams.get(KEPT_PARAMETER);
  url.search = kept ? new URLSearchParams({ [KEPT_PARAMETER]: kept }).toString() : '';
  url.hash = '';
  return { ...event, url: url.href };
}
