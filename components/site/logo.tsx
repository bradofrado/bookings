import Image from 'next/image';
import { cn } from '@/lib/utils';

/**
 * The file is about 600 KB, so load it as an image that browsers keep. Inlined
 * as a component, it would be part of every page. The name always stands next
 * to it, so it has no text of its own.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/logo-small.svg"
      alt=""
      width={48}
      height={48}
      unoptimized
      loading="eager"
      className={cn('shrink-0 object-contain', className)}
    />
  );
}
