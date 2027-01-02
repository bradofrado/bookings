/** Addresses for the contact details of a client, who can type anything there. */

export function getEmailHref(email: string): string {
  // Encoded, so that nothing after a "?" can add a recipient or a text.
  return `mailto:${encodeURIComponent(email).replaceAll('%40', '@')}`;
}

export function getPhoneHref(phone: string): string | undefined {
  // Stops at a letter, so that "x12" does not become part of the number.
  const number = phone.match(/^[\d\s+().-]+/)?.[0].replace(/[^\d+]/g, '');
  return number ? `tel:${number}` : undefined;
}

/** Undefined unless the text is a real handle, or the address of a profile. */
export function getInstagramHref(text: string): string | undefined {
  const handle = text
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/\/?(\?.*)?$/, '');
  const isHandle = /^(?!\.)(?!.*\.\.)[a-z0-9_.]{1,30}(?<!\.)$/i.test(handle);
  return isHandle ? `https://www.instagram.com/${handle}/` : undefined;
}
