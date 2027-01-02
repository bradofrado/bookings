import { SectionHeading } from '@/components/site/section-heading';

const steps = [
  {
    title: 'The plan',
    text: "I'll reply, usually within 24 hours, so that we can agree on a date, time and place.",
  },
  { title: 'The shoot', text: 'All you have to do is show up and enjoy it.' },
  {
    title: 'The photos',
    text: "You'll get your photos within 3 days. I email and text you a link to your online gallery, with a download PIN.",
  },
];

export function NextSteps() {
  return (
    <section>
      <SectionHeading title="What happens next" />
      <ol
        role="list"
        className="mx-auto mt-10 grid max-w-5xl gap-10 px-6 text-center md:grid-cols-3"
      >
        {steps.map(({ title, text }, index) => (
          <li key={title}>
            <p aria-hidden className="text-3xl text-muted-foreground">
              {index + 1}
            </p>
            <h3 className="site-heading mt-3 text-lg">{title}</h3>
            <p className="mx-auto mt-3 max-w-xs leading-relaxed">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
