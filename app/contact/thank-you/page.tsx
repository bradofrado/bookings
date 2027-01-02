import type { Metadata } from 'next';
import { DirectContact } from '@/components/contact/direct-contact';
import { NextSteps } from '@/components/contact/next-steps';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { PageBanner } from '@/components/site/page-banner';
import { getSinglePhoto } from '@/lib/photos/queries';
import { site } from '@/lib/site';

// It has an address of its own so that visits to it can be counted.
export const metadata: Metadata = {
  title: `Thank you | ${site.name}`,
  robots: { index: false },
};

export default async function ThankYouPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-16">
        <PageBanner
          photo={await getSinglePhoto('contact.banner')}
          title="Thank you"
          text="I have your message, and a receipt is on its way to your email address."
        />
        <div className="space-y-16 py-16 md:space-y-24 md:py-24">
          <p className="mx-auto max-w-2xl px-6 text-center text-xl leading-relaxed">
            This is a request, not a booking yet. Your session is booked only once I
            confirm it.
          </p>
          <NextSteps />
          <DirectContact
            title="Anything to add?"
            text="If the receipt does not arrive, or you forgot something, just let me know."
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
