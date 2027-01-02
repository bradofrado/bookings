'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { cleanEvent } from '@/lib/analytics/clean-event';

/** In the browser, because the layout cannot pass it a function from the server. */
export function VisitorCounts() {
  return (
    <>
      <Analytics beforeSend={cleanEvent} />
      <SpeedInsights beforeSend={cleanEvent} />
    </>
  );
}
