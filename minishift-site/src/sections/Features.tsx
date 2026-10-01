import Container from '../components/Container';
import { FEATURES } from '../content';

export default function Features() {
  return (
    <section id="features" className="bg-cream py-20 sm:py-28">
      <Container>
        <div className="grid gap-8 border-b border-ink pb-10 md:grid-cols-2 md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-signal">
              From draft to published roster
            </p>
            <h2 className="mt-5 font-display text-4xl leading-[1.02] tracking-tight sm:text-6xl">
              The week is built around real constraints.
            </h2>
          </div>
          <p className="max-w-xl text-lg leading-8 text-ink-soft md:justify-self-end">
            Start with staff, roles and availability. Minishift proposes the
            roster, keeps shift changes in one place and keeps the people
            paperwork beside it.
          </p>
        </div>
        <div>
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="grid gap-4 border-b border-ink/25 py-8 sm:grid-cols-[5rem_0.8fr_1.2fr] sm:items-start sm:gap-8 sm:py-10"
            >
              <span className="font-display text-2xl text-signal">
                {feature.number}
              </span>
              <h3 className="font-display text-2xl leading-tight sm:text-3xl">
                {feature.title}
              </h3>
              <p className="max-w-xl text-base leading-7 text-ink-soft">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
