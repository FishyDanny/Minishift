import type { ReactNode } from 'react';
import Container from './Container';

interface SectionProps {
  id?: string;
  label: string;
  tone?: 'ground' | 'band';
  children: ReactNode;
}

/**
 * One section of the ruled report layout: a quiet label in a left rail and
 * the content beside it, under a hairline rule.
 */
export default function Section({
  id,
  label,
  tone = 'ground',
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      className={`border-t border-line py-14 sm:py-20 lg:py-24 ${tone === 'band' ? 'bg-band' : ''}`}
    >
      <Container>
        <div className="grid gap-x-10 gap-y-5 lg:grid-cols-[12rem_minmax(0,1fr)]">
          <p className="rail-label lg:pt-[0.7rem]">{label}</p>
          <div>{children}</div>
        </div>
      </Container>
    </section>
  );
}
