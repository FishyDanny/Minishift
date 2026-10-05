import Container from '../components/Container';
import LimitDiagram, { type LimitKind } from '../components/LimitDiagram';
import Sheet from '../components/Sheet';
import { COMPLIANCE_LIMITS } from '../content';

const LIMIT_KINDS: readonly LimitKind[] = ['daily', 'monthly', 'rest'];

export default function Problem() {
  return (
    <Sheet
      id="product"
      tone="white"
      above="canary"
      className="pb-20 pt-24 sm:pb-28 sm:pt-28"
    >
      <Container>
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr] lg:gap-16">
          <h2 className="printed max-w-3xl text-[clamp(2.75rem,6.6vw,5.25rem)]">
            A spreadsheet can add hours. It cannot refuse a bad roster.
          </h2>
          <div className="lg:pt-3">
            <p className="max-w-xl text-lg leading-8">
              Manual rosters make the manager remember every limit while
              juggling availability, roles and coverage. Minishift puts three
              documented constraints inside the solver, where the decision is
              made.
            </p>
            <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft">
              It is a rostering control, not an award interpretation service.
              The operator remains responsible for confirming the conditions
              that apply to their workplace.
            </p>
          </div>
        </div>

        <figure className="field mt-14 max-w-3xl border border-ink bg-canary pb-5">
          <figcaption className="field-label">
            Minishift product roadmap
          </figcaption>
          <blockquote className="printed text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.02]">
            &ldquo;Distribution is the bottleneck, not the product.&rdquo;
          </blockquote>
        </figure>

        <ul className="mt-16 border-t-2 border-ink">
          {COMPLIANCE_LIMITS.map((limit, index) => (
            <li
              key={limit.value}
              className="grid gap-6 border-b border-ink py-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:items-center md:gap-14 md:py-10"
            >
              <div>
                <h3 className="printed text-[clamp(2.5rem,5vw,3.75rem)]">
                  {limit.value} {limit.label}
                </h3>
                <p className="mt-3 max-w-md text-base leading-7 text-ink-soft">
                  {limit.detail}
                </p>
              </div>
              <LimitDiagram kind={LIMIT_KINDS[index] ?? 'rest'} />
            </li>
          ))}
        </ul>
      </Container>
    </Sheet>
  );
}
