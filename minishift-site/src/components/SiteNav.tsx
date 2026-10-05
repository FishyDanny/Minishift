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

/** The header strip: wordmark, links and the main action, ruled in ink. */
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

  return (
    <nav aria-label="Primary navigation" className="border-b-2 border-ink">
      <div className="flex min-h-[4.5rem] items-center justify-between gap-6">
        <Logo />
        <div className="hidden items-center gap-5 md:flex lg:gap-8">
          {links.map((link) => (
            <a
              key={link.href + link.label}
              href={link.href}
              aria-current={isCurrent(link) ? 'page' : undefined}
              className="whitespace-nowrap text-[1.0625rem] font-semibold text-ink no-underline hover:underline aria-[current=page]:underline aria-[current=page]:decoration-[3px]"
            >
              {link.label}
            </a>
          ))}
          <Button
            href={action.href}
            className="min-h-11 whitespace-nowrap text-base"
            label={action.ariaLabel}
          >
            {actionLabel()}
          </Button>
        </div>
      </div>
      <div className="-mx-[var(--gutter)] flex border-t-2 border-ink md:hidden">
        {links.map((link) => (
          <a
            key={link.href + link.label}
            href={link.href}
            aria-current={isCurrent(link) ? 'page' : undefined}
            className="flex min-h-11 flex-1 items-center justify-center border-r-2 border-ink px-1 text-[0.9375rem] font-semibold text-ink no-underline last:border-r-0 aria-[current=page]:bg-night aria-[current=page]:text-lit"
          >
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
