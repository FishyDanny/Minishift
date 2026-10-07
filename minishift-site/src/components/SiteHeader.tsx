import Button from './Button';
import Container from './Container';
import Logo from './Logo';
import { contactUrl, isBackendLive, primaryAction } from '../config';

const NAV_LINKS = [
  { href: '/#product', label: 'Product' },
  { href: '/pricing/', label: 'Early access' },
  { href: '/#faq', label: 'Questions' },
  { href: '/privacy/', label: 'Privacy' },
] as const;

function headerActionLabel(): string {
  if (isBackendLive()) return 'Start free';
  return contactUrl() ? 'Get in touch' : 'Register interest';
}

export default function SiteHeader() {
  const action = primaryAction();

  return (
    <header className="border-b border-line bg-ground">
      <Container>
        <div className="flex min-h-[4.5rem] items-center justify-between gap-4">
          <a
            href="/"
            className="flex items-center gap-3 text-ink no-underline"
            aria-label="Minishift home"
          >
            <Logo />
            <span className="flex flex-col">
              <span className="text-[1.125rem] font-semibold leading-none tracking-[-0.01em]">
                Minishift
              </span>
              <span className="mt-1 text-xs leading-none text-ink-3">
                Australian shift-work teams
              </span>
            </span>
          </a>
          <nav
            className="hidden items-center gap-8 md:flex"
            aria-label="Primary navigation"
          >
            <ul className="m-0 flex list-none items-center gap-7 p-0 text-[0.9375rem] font-medium">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    className="text-ink-2 no-underline hover:text-ink hover:underline"
                    href={link.href}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <Button
              href={action.href}
              className="min-h-10 px-4 py-2"
              label={action.ariaLabel}
            >
              {headerActionLabel()}
            </Button>
          </nav>
        </div>
        <nav className="md:hidden" aria-label="Site sections">
          <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0 pb-1 text-[0.9375rem] font-medium">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  className="inline-flex min-h-11 items-center text-ink-2 no-underline"
                  href={link.href}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </header>
  );
}
