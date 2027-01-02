import type { Testimonial } from '@/components/site/testimonial-cards';
import type { ServicePage } from '@/lib/services/pages';

interface PlacedTestimonial extends Testimonial {
  /** The pages that it suits. Each page shows the first one that suits it. */
  pages: ServicePage[];
}

/**
 * Only add real reviews, in the client's own words, that the client agreed to
 * have quoted. Nothing shows while the list is empty.
 */
export const testimonials: PlacedTestimonial[] = [];
