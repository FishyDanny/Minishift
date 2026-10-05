import Container from '../components/Container';
import Field from '../components/Field';
import { FEATURES } from '../content';

export default function Features() {
  return (
    <Field id="features" tone="noon" className="pb-24 pt-24 sm:pb-28 sm:pt-28">
      <Container>
        <div className="grid gap-8 md:grid-cols-2 md:items-end">
          <h2 className="t-section">
            The week is built around real constraints.
          </h2>
          <p className="t-lede max-w-xl md:justify-self-end">
            Start with staff, roles and availability. Minishift proposes the
            roster, keeps shift changes in one place and keeps the people
            paperwork beside it.
          </p>
        </div>
        <ul className="mt-14 border-t-2 border-ink">
          {FEATURES.map((feature) => (
            <li
              key={feature.title}
              className="grid gap-4 border-b-2 border-ink py-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:items-center md:gap-12 md:py-7"
            >
              <h3 className="lit t-row w-fit max-w-full px-5 py-4">
                {feature.title}
              </h3>
              <p className="max-w-xl text-base leading-7 text-ink-soft">
                {feature.description}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </Field>
  );
}
