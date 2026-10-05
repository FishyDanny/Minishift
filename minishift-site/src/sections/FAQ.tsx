import Container from '../components/Container';
import Field, { type FieldTone } from '../components/Field';
import { FAQS } from '../content';

interface FaqProps {
  tone?: FieldTone;
}

export default function FAQ({ tone = 'dusk' }: FaqProps) {
  return (
    <Field id="faq" tone={tone} className="py-24 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <h2 className="t-section">
              Questions an Australian operator should ask.
            </h2>
            <p className="mt-6 max-w-sm text-base leading-7 text-ink-soft">
              Plain answers, including where the current product stops.
            </p>
          </div>
          <div className="border-t-2 border-ink">
            {FAQS.map((faq) => (
              <details key={faq.question} className="border-b-2 border-ink">
                <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center justify-between gap-6 py-4 text-left">
                  <span className="t-row">{faq.question}</span>
                  <span className="disc-toggle" aria-hidden="true">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M4 10h12" strokeLinecap="square" />
                      <path
                        className="bar-v"
                        d="M10 4v12"
                        strokeLinecap="square"
                      />
                    </svg>
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 text-base leading-7 text-ink-soft">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </Field>
  );
}
