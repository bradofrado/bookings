import 'server-only';
import { getActiveLocations, getAvailableDays } from '@/lib/actions/booking.actions';
import { getTodayInDenver } from '@/lib/dates';
import { describeError } from '@/lib/describe-error';
import { servicePages } from '@/lib/services/pages';
import { getPublicServices } from '@/lib/services/queries';
import { formatPrice } from '@/lib/utils';

export interface ServiceOption {
  value: string;
  /** Such as "Couple, $100, 40 min". */
  label: string;
}

export interface ServiceGroup {
  /** Null for services that are on no page. */
  label: string | null;
  services: ServiceOption[];
}

/** What the contact form offers. A list is null when it could not be loaded. */
export interface InquiryFormOptions {
  serviceGroups: ServiceGroup[] | null;
  locations: { id: number; name: string }[] | null;
  /** `YYYY-MM-DD` */
  today: string;
  /** The days of the month of `today` that can be chosen. */
  firstDays: string[] | null;
}

/** Never throws, so that the rest of the form works when a list is missing. */
export async function getInquiryFormOptions(): Promise<InquiryFormOptions> {
  const today = getTodayInDenver();
  const [serviceGroups, locations, days] = await Promise.all([
    getServiceGroups(),
    getActiveLocations(),
    getAvailableDays(today.slice(0, 7)),
  ]);
  return {
    serviceGroups,
    locations: locations.success
      ? locations.data.map(({ id, name }) => ({ id, name }))
      : null,
    today,
    firstDays: days.success ? days.data : null,
  };
}

async function getServiceGroups(): Promise<ServiceGroup[] | null> {
  try {
    const services = await getPublicServices();
    return [...servicePages, { key: null, label: null }]
      .map(({ key, label }) => ({
        label,
        services: services
          .filter(({ page }) => page === key)
          .map((service) => ({
            value: service.value,
            label: `${service.label}, ${formatPrice(service.price)}, ${service.duration} min`,
          })),
      }))
      .filter((group) => group.services.length > 0);
  } catch (error) {
    console.error('Failed to load the services of the contact form:', describeError(error));
    return null;
  }
}
