/**
 * The address of this site, with its protocol and no trailing slash.
 * Call it on the server: browsers cannot read the Vercel variable.
 */
export function getSiteUrl(): string {
  const address =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    // Vercel gives this one without https://.
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    'http://localhost:3000';

  const withProtocol = /^https?:\/\//i.test(address)
    ? address
    : `https://${address}`;

  return withProtocol.replace(/\/+$/, '');
}
