export function SectionHeading({
  title,
  eyebrow,
}: {
  title: string;
  /** A small line above the title. */
  eyebrow?: string;
}) {
  return (
    <div className="mx-auto max-w-4xl px-6 text-center">
      {eyebrow ? (
        <p className="mb-3 break-words text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="site-heading text-balance text-2xl text-foreground md:text-4xl">
        {title}
      </h2>
    </div>
  );
}
