import { SectionHeading } from '@/components/site/section-heading';
import { focusRing } from '@/components/site/styles';
import { site } from '@/lib/site';
import { cn } from '@/lib/utils';

const linkStyle = cn('inline-block py-2 text-lg underline underline-offset-4', focusRing);

/** The email address and phone number, for people who would rather not use the form. */
export function DirectContact({ title, text }: { title: string; text: string }) {
  return (
    <section>
      <SectionHeading title={title} />
      <div className="mx-auto mt-6 max-w-xl px-6 text-center leading-relaxed">
        <p>{text}</p>
        <p className="mt-4 flex flex-wrap justify-center gap-x-8">
          <a href={`mailto:${site.email}`} className={linkStyle}>
            {site.email}
          </a>
          <a href={site.phone.href} className={linkStyle}>
            {site.phone.label}
          </a>
        </p>
      </div>
    </section>
  );
}
