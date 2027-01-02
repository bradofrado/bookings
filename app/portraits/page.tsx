import type { Metadata } from 'next';
import { SessionPage } from '@/components/site/session-page';
import { serviceContent } from '@/content/services';
import { site } from '@/lib/site';

const { title, intro, description } = serviceContent.portraits;

export const metadata: Metadata = {
  title: `${title} | ${site.name}`,
  description,
};

export default function PortraitsPage() {
  return (
    <SessionPage
      title={title}
      intro={intro}
      page="portraits"
      galleries={[
        { spot: 'portraits.individuals', heading: 'Individuals' },
        { spot: 'portraits.graduates', heading: 'Graduates' },
        { spot: 'portraits.brand', heading: 'Brand' },
      ]}
    />
  );
}
