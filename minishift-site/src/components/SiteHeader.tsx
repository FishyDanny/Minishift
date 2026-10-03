import Button from './Button';
import Container from './Container';
import { contactUrl, isBackendLive, primaryAction } from '../config';

export default function SiteHeader() {
  return (
    <header className="bg-ink text-paper">
      <Container>
        <nav
          className="flex min-h-20 items-center justify-between border-b border-paper/20"
          aria-label="Primary navigation"
        >
          <a
            href="/"
            className="flex items-center gap-3 font-bold tracking-tight text-paper no-underline"
            aria-label="Minishift home"
          >
            <span className="grid h-9 w-9 place-items-center border border-paper/60 font-display text-xl">
              M
            </span>
            <span className="text-lg">Minishift</span>
          </a>
          <div className="flex items-center gap-5 text-sm font-semibold sm:gap-8">
            <a
              className="hidden text-paper/80 hover:text-paper sm:inline"
              href="/#product"
            >
              Product
            </a>
            <a
              className="hidden text-paper/80 hover:text-paper sm:inline"
              href="/pricing/"
            >
              Early access
            </a>
            <a
              className="hidden text-paper/80 hover:text-paper md:inline"
              href="/privacy/"
            >
              Privacy
            </a>
            <Button
              href={primaryAction().href}
              className="min-h-10 px-4 py-2"
              label={primaryAction().ariaLabel}
            >
              {isBackendLive()
                ? 'Start free'
                : contactUrl()
                  ? 'Get in touch'
                  : 'Register interest'}
            </Button>
          </div>
        </nav>
      </Container>
    </header>
  );
}
