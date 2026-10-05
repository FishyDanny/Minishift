import Button from './Button';
import Logo from './Logo';
import { contactUrl, isBackendLive, primaryAction } from '../config';

interface NavLink {
  href: string;
  label: string;
}

interface SiteNavProps {
  /** On the home page the in-page anchors replace the cross-page ones. */
  home?: boolean;
  current?: 'early-access' | 'privacy';
}

function actionLabel(): string {
  if (isBackendLive()) return 'Start free';
  return contactUrl() ? 'Get in touch' : 'Register interest';
}

/** The printed header strip of the docket: wordmark, links and the main action. */
export default function SiteNav({ home = false, current }: SiteNavProps) {
  const action = primaryAction();
  const links: NavLink[] = home
    ? [
        { href: '#product', label: 'Product' },
        { href: '/pricing/', label: 'Early access' },
        { href: '#faq', label: 'Questions' },
        { href: '/privacy/', label: 'Privacy' },
      ]
    : [
        { href: '/#product', label: 'Product' },
        { href: '/pricing/', label: 'Early access' },
        { href: '/#faq', label: 'Questions' },
        { href: '/privacy/', label: 'Privacy' },
      ];

  const isCurrent = (link: NavLink): boolean =>
    (current === 'early-access' && link.href === '/pricing/') ||
    (current === 'privacy' && link.href === '/privacy/');

  const linkClasses =
    'text-sm font-semibold text-ink no-underline hover:underline aria-[current=page]:underline aria-[current=page]:decoration-2';

  return (
    <nav aria-label="Primary navigation" className="border-b-2 border-ink">
      <div className="flex min-h-16 items-center justify-between gap-6">
        <Logo />
        <div className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href + link.label}
              href={link.href}
              aria-current={isCurrent(link) ? 'page' : undefined}
              className={linkClasses}
            >
              {link.label}
            </a>
          ))}
          <Button
            href={action.href}
            className="min-h-11 px-4 py-1.5 text-[1.2rem]"
            label={action.ariaLabel}
          >
            {actionLabel()}
          </Button>
        </div>
      </div>
      <div className="-mx-5 flex border-t border-ink sm:-mx-8 md:hidden">
        {links.map((link) => (
          <a
            key={link.href + link.label}
            href={link.href}
            aria-current={isCurrent(link) ? 'page' : undefined}
            className="flex min-h-11 flex-1 items-center justify-center border-r border-ink px-1 text-[0.8125rem] font-semibold text-ink no-underline last:border-r-0 aria-[current=page]:bg-ink aria-[current=page]:text-canary"
          >
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
