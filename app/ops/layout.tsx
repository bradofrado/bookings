// data-ops switches the font to Inter, see app/globals.css.
export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return <div data-ops>{children}</div>;
}
