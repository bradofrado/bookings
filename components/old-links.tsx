'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Parts of the old one-page site, and the pages that replaced them. */
const newPages = new Map([
  ['#booking', '/contact'],
  ['#gallery', '/portfolio'],
  ['#services', '/pricing'],
]);

/**
 * Sends links that people shared to parts of the old home page to the right
 * page. Browsers never send the part after `#`, so the server cannot do it.
 */
export function OldLinks() {
  const router = useRouter();

  useEffect(() => {
    function follow() {
      const page = newPages.get(window.location.hash);
      // Replaces the address, or Back would lead here and forward again.
      if (page) router.replace(page);
    }

    follow();
    // Somebody can also open an old link while the home page is showing.
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [router]);

  return null;
}
