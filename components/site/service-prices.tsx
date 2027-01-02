import { site } from '@/lib/site';
import type { BookingService } from '@/lib/types/booking.types';
import { formatPrice } from '@/lib/utils';
import { ButtonLink } from './button-link';

/** Each service with its length, its price and a button that books it. */
export function ServicePrices({
  services,
}: {
  services: Pick<BookingService, 'value' | 'label' | 'price' | 'duration'>[];
}) {
  return (
    <ul role="list" className="mt-8 w-full space-y-8">
      {services.map(({ value, label, price, duration }) => (
        <li key={value}>
          <h3 className="break-words text-lg">{label}</h3>
          <p className="mt-1 text-muted-foreground">
            {`${formatPrice(price)} · ${duration} min`}
          </p>
          <ButtonLink
            href={`${site.bookHref}?service=${encodeURIComponent(value)}`}
            label="Book"
            ariaLabel={`Book: ${label}`}
            className="mt-4"
          />
        </li>
      ))}
    </ul>
  );
}
