import Section from '../components/Section';
import { FEATURES } from '../content';

export default function Features() {
  return (
    <Section id="features" label="From draft to published roster" tone="band">
      <h2 className="max-w-[26ch] text-headline font-semibold">
        The week is built around real constraints.
      </h2>
      <p className="mt-6 max-w-[40rem] text-lead text-ink-2">
        Start with staff, roles and availability. Minishift proposes the
        roster, keeps shift changes in one place and keeps the people
        paperwork beside it.
      </p>
      <ol className="m-0 mt-10 list-none border-t border-line-strong p-0">
        {FEATURES.map((feature) => (
          <li
            key={feature.title}
            className="grid gap-x-10 gap-y-2 border-b border-line-strong py-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:py-7"
          >
            <h3 className="text-title font-semibold">
              {feature.title}
            </h3>
            <p className="m-0 text-base leading-7 text-ink-2">
              {feature.description}
            </p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
