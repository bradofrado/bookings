import type { BookingService } from '@/lib/types/booking.types';
import { formatPrice } from '@/lib/utils';
import { site } from '@/lib/site';
import { ButtonLink } from './button-link';

/** A card for each service. A row that is not full is centered. */
export function SessionList({ services }: { services: BookingService[] }) {
  return (
    <ul
      role="list"
      className="mx-auto flex max-w-6xl flex-wrap justify-center gap-6 px-6"
    >
      {services.map((service) => (
        <li
          key={service.id}
          className="flex w-full max-w-md flex-col items-center bg-brand-sand px-6 py-10 text-center md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"
        >
          <h3 className="max-w-full text-balance break-words text-xl text-foreground">
            {service.label}
          </h3>
          <p className="mt-3 text-lg text-muted-foreground">
            {`${formatPrice(service.price)} · ${service.duration} min`}
          </p>
          {service.description ? (
            <p className="mt-4 max-w-full break-words leading-relaxed text-foreground">
              {service.description}
            </p>
          ) : null}
          {/* Keeps the buttons of a row level when the texts differ in length. */}
          <div className="mt-auto pt-8">
            <ButtonLink
              href={`${site.bookHref}?service=${encodeURIComponent(service.value)}`}
              label="Book"
              ariaLabel={`Book: ${service.label}`}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
