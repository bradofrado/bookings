import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { focusRing } from '@/components/site/styles';
import { privacy } from '@/content/privacy';
import { site } from '@/lib/site';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: `Privacy | ${site.name}`,
  description: `What ${site.name} learns about you when you use this website, why, and who handles it.`,
};

const headingStyle = 'site-heading text-xl md:text-2xl';

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-16">
        <div className="mx-auto max-w-3xl px-6 py-16 text-lg leading-relaxed md:py-24">
          <h1 className="site-heading text-3xl md:text-5xl">{privacy.title}</h1>
          <p className="mt-4 text-base text-muted-foreground">
            Last updated {privacy.updated}
          </p>
          <p className="mt-8">{privacy.intro}</p>
          {privacy.sections.map(({ title, paragraphs, items }) => (
            <section key={title} className="mt-12 space-y-4">
              <h2 className={headingStyle}>{title}</h2>
              {paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {items ? (
                <ul className="list-disc space-y-2 pl-6">
                  {items.map(({ name, text }) => (
                    <li key={text}>
                      {name ? <strong className="font-medium">{name}</strong> : null}
                      {name ? ' ' : null}
                      {text}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          <section className="mt-12 space-y-4">
            <h2 className={headingStyle}>{privacy.deletion.title}</h2>
            <p>
              {privacy.deletion.before}
              <a
                href={`mailto:${site.email}`}
                className={cn('underline underline-offset-4', focusRing)}
              >
                {site.email}
              </a>
              {privacy.deletion.after}
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
