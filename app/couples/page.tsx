import type { Metadata } from 'next';
import { SessionPage } from '@/components/site/session-page';
import { serviceContent } from '@/content/services';
import { site } from '@/lib/site';

const { title, intro, description } = serviceContent.couples;

export const metadata: Metadata = {
  title: `${title} | ${site.name}`,
  description,
};

export default function CouplesPage() {
  return (
    <SessionPage
      title={title}
      intro={intro}
      page="couples"
      galleries={[{ spot: 'couples.gallery' }]}
    />
  );
}
