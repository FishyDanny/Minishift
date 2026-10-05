import Container from '../components/Container';
import Sheet from '../components/Sheet';
import { FEATURES } from '../content';

export default function Features() {
  return (
    <Sheet
      id="features"
      tone="rose"
      above="white"
      className="pb-20 pt-24 sm:pb-28 sm:pt-28"
    >
      <Container>
        <div className="grid gap-8 md:grid-cols-2 md:items-end">
          <h2 className="printed text-[clamp(2.75rem,6.2vw,5rem)]">
            The week is built around real constraints.
          </h2>
          <p className="max-w-xl text-lg leading-8 md:justify-self-end">
            Start with staff, roles and availability. Minishift proposes the
            roster, keeps shift changes in one place and keeps the people
            paperwork beside it.
          </p>
        </div>
        <div className="docket-stack docket-stack-on-rose mt-14">
          <ul className="docket">
            {FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="grid border-b border-ink last:border-b-0 sm:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]"
              >
                <h3 className="printed px-5 pb-2 pt-6 text-[clamp(1.9rem,3.2vw,2.5rem)] sm:border-r sm:border-ink sm:px-7 sm:py-7">
                  {feature.title}
                </h3>
                <p className="max-w-xl px-5 pb-6 text-base leading-7 text-ink-soft sm:px-7 sm:py-7">
                  {feature.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Sheet>
  );
}
