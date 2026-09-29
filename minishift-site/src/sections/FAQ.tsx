import Container from '../components/Container';
import { FAQS } from '../content';

export default function FAQ() {
  return (
    <section id="faq" className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-signal">
              Before you try it
            </p>
            <h2 className="mt-5 font-display text-5xl leading-none tracking-tight sm:text-6xl">
              Questions an Australian operator should ask.
            </h2>
            <p className="mt-6 text-base leading-7 text-ink-soft">
              Plain answers, including where the current product stops.
            </p>
          </div>
          <div className="border-t border-ink">
            {FAQS.map((faq, index) => (
              <details
                key={faq.question}
                className="group border-b border-ink/30 py-6"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-8 text-left font-display text-xl leading-tight sm:text-2xl">
                  <span>
                    <span className="mr-4 text-sm font-sans font-bold text-signal">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {faq.question}
                  </span>
                  <span
                    className="mt-1 grid h-7 w-7 flex-none place-items-center border border-ink text-lg leading-none group-open:bg-ink group-open:text-paper"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="ml-10 mt-4 max-w-2xl text-sm leading-7 text-ink-soft sm:text-base">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
