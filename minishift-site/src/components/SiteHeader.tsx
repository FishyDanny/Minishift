import Button from './Button';
import Container from './Container';
import Logo from './Logo';
import SkipLink from './SkipLink';
import { headerActionLabel, primaryAction } from '../config';
import { pageKindForPath, type PageKind } from '../routes';

interface NavLink {
  href: string;
  label: string;
  /** The page this link opens, when it opens a page rather than an anchor. */
  page?: PageKind;
}

const NAV_LINKS: readonly NavLink[] = [
  { href: '/#product', label: 'Product' },
  { href: '/pricing/', label: 'Early access', page: 'pricing' },
  { href: '/#faq', label: 'Questions' },
  { href: '/privacy/', label: 'Privacy', page: 'privacy' },
];

const currentLinkClasses =
  'aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-accent';

export default function SiteHeader() {
  const action = primaryAction();
  const currentPage = pageKindForPath(window.location.pathname);
  const ariaCurrent = (link: NavLink) =>
    link.page === currentPage ? ('page' as const) : undefined;

  return (
    <>
      <SkipLink />
      <header className="border-b border-line bg-ground">
        <Container>
          <div className="flex min-h-[4.5rem] items-center justify-between gap-4">
            <a
              href="/"
              className="flex min-h-11 items-center gap-3 text-ink no-underline"
              aria-label="Minishift home"
            >
              <Logo />
              <span className="flex flex-col">
                <span className="text-[1.125rem] font-semibold leading-none tracking-[-0.01em]">
                  Minishift
                </span>
                <span className="mt-1 whitespace-nowrap text-xs leading-none text-ink-3">
                  Australian shift-work teams
                </span>
              </span>
            </a>
            <div className="flex items-center gap-8">
              <nav className="hidden lg:block" aria-label="Primary navigation">
                <ul className="m-0 flex list-none items-center gap-7 p-0 text-[0.9375rem] font-medium">
                  {NAV_LINKS.map((link) => (
                    <li key={link.href}>
                      <a
                        className={`whitespace-nowrap text-ink-2 no-underline hover:text-ink hover:underline ${currentLinkClasses}`}
                        href={link.href}
                        aria-current={ariaCurrent(link)}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              {/* Below 768px the fixed bottom bar carries this action instead. */}
              <div className="hidden md:block">
                <Button
                  href={action.href}
                  className="min-h-10 whitespace-nowrap px-4 py-2"
                  label={action.ariaLabel}
                >
                  {headerActionLabel()}
                </Button>
              </div>
            </div>
          </div>
          <nav className="lg:hidden" aria-label="Site sections">
            <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0 pb-1 text-[0.9375rem] font-medium">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    className={`inline-flex min-h-11 items-center text-ink-2 no-underline hover:text-ink ${currentLinkClasses}`}
                    href={link.href}
                    aria-current={ariaCurrent(link)}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </header>
    </>
  );
}
