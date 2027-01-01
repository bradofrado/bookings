import { cn } from '@/lib/utils';

export interface Testimonial {
  quote: string;
  name: string;
}

const columns = ['', 'max-w-2xl', 'max-w-4xl md:grid-cols-2', 'max-w-6xl md:grid-cols-3'];

/** Shows the first three testimonials. */
export function TestimonialCards({
  testimonials,
}: {
  testimonials: Testimonial[];
}) {
  const shown = testimonials.slice(0, 3);
  if (shown.length === 0) return null;

  return (
    <ul role="list" className={cn('mx-auto grid gap-6 px-6', columns[shown.length])}>
      {shown.map((testimonial, index) => (
        <li key={index} className="min-w-0 bg-brand-sand">
          <figure className="flex h-full flex-col justify-between gap-6 p-8 text-center">
            <blockquote className="break-words leading-relaxed text-foreground">
              {testimonial.quote}
            </blockquote>
            <figcaption className="break-words text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
              {testimonial.name}
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
