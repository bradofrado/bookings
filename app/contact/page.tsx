import type { Metadata } from 'next';
import { ContactForm } from '@/components/contact/contact-form';
import { DirectContact } from '@/components/contact/direct-contact';
import { NextSteps } from '@/components/contact/next-steps';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { PageBanner } from '@/components/site/page-banner';
import { getCurrentUser } from '@/lib/actions/auth.actions';
import { getInquiryFormOptions } from '@/lib/inquiries/form-options';
import { getSinglePhoto } from '@/lib/photos/queries';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: `Contact | ${site.name}`,
  description:
    'Ask for a photo session with Kylie, or send a question. Choose a session, a place and the dates that suit you.',
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string | string[] }>;
}) {
  // First, because it tells the build to leave this page to each visit, before
  // anything is loaded from the database.
  const { service } = await searchParams;
  const [photo, options, user] = await Promise.all([
    getSinglePhoto('contact.banner'),
    getInquiryFormOptions(),
    getCurrentUser(),
  ]);
  const isOffered = options.serviceGroups?.some(({ services }) =>
    services.some(({ value }) => value === service)
  );
  const fullName: unknown = user?.user_metadata.full_name;

  return (
    <>
      <SiteHeader />
      <main className="pt-16">
        <PageBanner
          photo={photo}
          title="Let's plan your session"
          text="Tell me what you have in mind to book a session, or just ask me a question."
        />
        <div className="space-y-16 py-16 md:space-y-24 md:py-24">
          <section className="px-4 sm:px-6">
            <div className="mx-auto max-w-3xl bg-brand-sand px-5 py-10 sm:px-12 sm:py-14">
              <h2 className="site-heading mb-8 text-center text-2xl md:text-3xl">
                Send me a message
              </h2>
              <ContactForm
                {...options}
                initial={{
                  service: isOffered ? String(service) : '',
                  name: typeof fullName === 'string' ? fullName : '',
                  email: user?.email ?? '',
                  phone: user?.phone ?? '',
                }}
              />
            </div>
          </section>
          <NextSteps />
          <DirectContact
            title="Rather not use the form?"
            text="You can also email, call or text me."
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
