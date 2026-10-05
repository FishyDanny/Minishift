import Container from '../components/Container';
import Field from '../components/Field';
import LimitDiagram, { type LimitKind } from '../components/LimitDiagram';
import { COMPLIANCE_LIMITS } from '../content';

const LIMIT_KINDS: readonly LimitKind[] = ['daily', 'monthly', 'rest'];

export default function Problem() {
  return (
    <Field
      id="product"
      tone="morning"
      className="pb-24 pt-24 sm:pb-28 sm:pt-28"
    >
      <Container>
        <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          <h2 className="t-section max-w-3xl">
            A spreadsheet can add hours. It cannot refuse a bad roster.
          </h2>
          <div className="lg:pt-3">
            <p className="t-lede max-w-xl">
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

        <figure className="lit mt-14 max-w-3xl px-5 pb-6 pt-4 sm:px-7">
          <figcaption className="t-label">Minishift product roadmap</figcaption>
          <blockquote className="mt-3 text-[clamp(1.6rem,3.2vw,2.4rem)] font-extrabold leading-[1.08] tracking-[-0.02em]">
            &ldquo;Distribution is the bottleneck, not the product.&rdquo;
          </blockquote>
        </figure>

        <ul className="mt-16 border-t-2 border-ink">
          {COMPLIANCE_LIMITS.map((limit, index) => (
            <li
              key={limit.value}
              className="grid gap-6 border-b-2 border-ink py-9 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:items-center md:gap-14 md:py-11"
            >
              <div>
                <h3 className="text-[clamp(2.4rem,4.6vw,3.5rem)] font-extrabold leading-[1] tracking-[-0.03em]">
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
    </Field>
  );
}
