import { Logo } from '@/components/site/logo';
import { NavLink } from '@/components/site/nav-link';
import { focusRing } from '@/components/site/styles';
import { getMenuLinks, site } from '@/lib/site';
import { cn } from '@/lib/utils';

const linkStyle = cn(
  'text-sm tracking-wide text-muted-foreground transition-colors hover:text-foreground',
  focusRing
);
const rowStyle = 'flex flex-wrap items-center justify-center gap-x-8 gap-y-4';

export function SiteFooter() {
  return (
    <footer className="border-t border-brand-taupe/40 bg-brand-sand/30 py-16">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-6 text-center">
        <Logo className="size-16" />
        <nav aria-label="Footer">
          <ul role="list" className={rowStyle}>
            {getMenuLinks().map((link) => (
              <li key={link.href}>
                <NavLink {...link} />
              </li>
            ))}
            <li>
              <NavLink href="/login" label="Client login" />
            </li>
            <li>
              <NavLink href="/privacy" label="Privacy" />
            </li>
          </ul>
        </nav>
        <ul role="list" className={rowStyle}>
          <li>
            <a href={`mailto:${site.email}`} className={linkStyle}>
              {site.email}
            </a>
          </li>
          <li>
            <a href={site.phone.href} className={linkStyle}>
              {site.phone.label}
            </a>
          </li>
          {site.socialLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} className={linkStyle}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} {site.name}
        </p>
      </div>
    </footer>
  );
}
