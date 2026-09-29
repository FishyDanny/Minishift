import Container from '../components/Container';
import { COMPLIANCE_LIMITS } from '../content';

export default function Problem() {
  return (
    <section id="product" className="border-b border-ink/20 py-20 sm:py-28">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-signal">
              The compliance wedge
            </p>
            <h2 className="mt-5 max-w-xl font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
              A spreadsheet can add hours. It cannot refuse a bad roster.
            </h2>
          </div>
          <div className="lg:pt-8">
            <p className="max-w-2xl text-xl leading-9 text-ink-soft">
              Manual rosters make the manager remember every limit while
              juggling availability, roles and coverage. Minishift puts three
              documented constraints inside the solver, where the decision is
              made.
            </p>
            <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
              It is a rostering control, not an award interpretation service.
              The operator remains responsible for confirming the conditions
              that apply to their workplace.
            </p>
          </div>
        </div>

        <blockquote className="mt-12 max-w-3xl border-l-4 border-signal bg-cream px-6 py-5 font-display text-2xl leading-snug sm:text-3xl">
          “Distribution is the bottleneck, not the product.”
          <footer className="mt-3 font-sans text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
            Minishift product roadmap
          </footer>
        </blockquote>

        <div className="mt-16 grid border-y border-ink sm:grid-cols-3">
          {COMPLIANCE_LIMITS.map((limit, index) => (
            <article
              key={limit.value}
              className={`py-8 sm:px-7 ${index > 0 ? 'border-t border-ink sm:border-l sm:border-t-0' : ''}`}
            >
              <p className="font-display text-6xl leading-none text-signal">
                {limit.value}
              </p>
              <h3 className="mt-3 text-sm font-bold uppercase tracking-[0.16em]">
                {limit.label}
              </h3>
              <p className="mt-3 text-sm leading-6 text-ink-soft">
                {limit.detail}
              </p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
