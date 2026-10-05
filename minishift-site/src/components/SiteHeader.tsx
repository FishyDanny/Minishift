import Container from './Container';
import SiteNav from './SiteNav';

interface SiteHeaderProps {
  current?: 'early-access' | 'privacy';
}

/** The header for the inner pages. The home page builds its own around the hero. */
export default function SiteHeader({ current }: SiteHeaderProps) {
  return (
    <header className="sheet sheet-canary">
      <Container>
        <SiteNav current={current} />
      </Container>
    </header>
  );
}
