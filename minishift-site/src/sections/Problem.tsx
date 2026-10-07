import Section from '../components/Section';
import { COMPLIANCE_LIMITS } from '../content';

export default function Problem() {
  return (
    <Section id="product" label="The compliance wedge">
      <h2 className="max-w-[28ch] text-[clamp(1.75rem,1.3rem+1.4vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.02em]">
        A spreadsheet can add hours. It cannot refuse a bad roster.
      </h2>
      <p className="mt-6 max-w-[40rem] text-[1.1875rem] leading-[1.65] text-ink-2">
        Manual rosters make the manager remember every limit while juggling
        availability, roles and coverage. Minishift puts three documented
        constraints inside the solver, where the decision is made.
      </p>

      <dl className="mt-10 border-t border-line-strong">
        {COMPLIANCE_LIMITS.map((limit) => (
          <div
            key={limit.value}
            className="grid gap-x-8 gap-y-1 border-b border-line py-6 sm:grid-cols-[6.5rem_minmax(0,13rem)_minmax(0,1fr)] sm:items-baseline"
          >
            <dt className="contents">
              <span className="text-[1.875rem] font-semibold leading-none tracking-[-0.02em] text-accent">
                {limit.value}
              </span>
              <span className="text-base font-semibold first-letter:uppercase">
                {limit.label}
              </span>
            </dt>
            <dd className="m-0 text-base leading-7 text-ink-2">
              {limit.detail}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 max-w-[40rem] rounded-[4px] border border-line-strong bg-panel px-5 py-4 sm:px-6 sm:py-5">
        <p className="m-0 text-base font-medium leading-7 text-ink">
          It is a rostering control, not an award interpretation service. The
          operator remains responsible for confirming the conditions that apply
          to their workplace.
        </p>
      </div>
    </Section>
  );
}
