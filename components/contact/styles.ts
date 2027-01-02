import { cn } from '@/lib/utils';

const ring =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-charcoal focus-visible:ring-offset-2';

/** Leaves room for the fixed header and the label when a field gets focus. */
const scrollRoom = 'scroll-mt-32';

/** Text of 16 px, because iPhones zoom in on fields with smaller text. */
export const inputStyle = cn(
  'h-12 w-full rounded-none border border-muted-foreground bg-white px-3 text-base text-foreground aria-[invalid=true]:border-2 aria-[invalid=true]:border-red-800 md:text-base',
  ring,
  scrollRoom
);

export const choiceStyle = cn('size-5 shrink-0 accent-brand-charcoal', ring, scrollRoom);

export const textButtonStyle = cn(
  'min-h-11 px-2 text-sm text-foreground underline underline-offset-4 hover:text-muted-foreground',
  ring
);

export const groupStyle = cn('min-w-0', ring, scrollRoom);
