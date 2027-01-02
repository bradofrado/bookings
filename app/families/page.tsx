import type { Metadata } from 'next';
import { SessionPage } from '@/components/site/session-page';
import { serviceContent } from '@/content/services';
import { site } from '@/lib/site';

const { title, intro, description } = serviceContent.families;

export const metadata: Metadata = {
  title: `${title} | ${site.name}`,
  description,
};

export default function FamiliesPage() {
  return (
    <SessionPage
      title={title}
      intro={intro}
      page="families"
      galleries={[{ spot: 'families.gallery' }]}
    />
  );
}
