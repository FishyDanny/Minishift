import { useId, type ReactNode } from 'react';
import Container from './Container';

interface SectionProps {
  id?: string;
  label: string;
  tone?: 'ground' | 'band';
  children: ReactNode;
}

/**
 * One section of the ruled report layout: a quiet label in a left rail and
 * the content beside it, under a hairline rule. Below 768px there is no room
 * for the rail, so the label is visually hidden and names the section for
 * assistive technology instead of sitting over the heading.
 */
export default function Section({
  id,
  label,
  tone = 'ground',
  children,
}: SectionProps) {
  const labelId = useId();

  return (
    <section
      id={id}
      aria-labelledby={labelId}
      className={`border-t border-line py-14 sm:py-20 lg:py-24 ${tone === 'band' ? 'bg-band' : ''}`}
    >
      <Container>
        <div className="grid gap-x-8 gap-y-5 md:grid-cols-[9rem_minmax(0,1fr)] lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-10">
          <p id={labelId} className="rail-label max-md:sr-only md:pt-[0.7rem]">
            {label}
          </p>
          <div>{children}</div>
        </div>
      </Container>
    </section>
  );
}
