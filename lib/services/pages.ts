/**
 * The public pages that list services.
 *
 * `booking_services.page` stores the keys, so renaming one needs a migration.
 */
export const servicePages = [
  { key: 'couples', label: 'Couples' },
  { key: 'families', label: 'Families' },
  { key: 'portraits', label: 'Portraits' },
] as const;

export type ServicePage = (typeof servicePages)[number]['key'];

export function isServicePage(page: unknown): page is ServicePage {
  return servicePages.some(({ key }) => key === page);
}
