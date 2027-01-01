/** An error beside what caused it. Screen readers say it as soon as it appears. */
export function PhotoErrorText({ id, children }: { id?: string; children?: string | null }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="text-sm text-red-700">
      {children}
    </p>
  );
}
