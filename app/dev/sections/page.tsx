import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Sections | Meadow & Co',
  robots: { index: false },
};

export default async function SectionsPage() {
  // Imported in here, so that a production build leaves the sample photos out.
  if (process.env.NODE_ENV !== 'production') {
    const { SectionSamples } = await import('./section-samples');
    return <SectionSamples />;
  }
  notFound();
}
