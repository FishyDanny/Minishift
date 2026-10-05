import Container from '../components/Container';
import Sheet, { type SheetTone } from '../components/Sheet';
import { FAQS } from '../content';

interface FaqProps {
  tone?: SheetTone;
  above?: SheetTone;
}

export default function FAQ({ tone = 'white', above = 'canary' }: FaqProps) {
  return (
    <Sheet id="faq" tone={tone} above={above} className="py-24 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <h2 className="printed text-[clamp(2.75rem,6vw,4.75rem)]">
              Questions an Australian operator should ask.
            </h2>
            <p className="mt-6 max-w-sm text-base leading-7 text-ink-soft">
              Plain answers, including where the current product stops.
            </p>
          </div>
          <div className="border-t-2 border-ink">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group border-b border-ink">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-left">
                  <span className="printed text-[clamp(1.5rem,2.4vw,1.9rem)] leading-[1.02]">
                    {faq.question}
                  </span>
                  <svg
                    className="h-5 w-5 flex-none text-ink"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden="true"
                  >
                    <path d="M3 10h14" strokeLinecap="square" />
                    <path
                      className="origin-center transition-transform duration-200 group-open:scale-y-0"
                      d="M10 3v14"
                      strokeLinecap="square"
                    />
                  </svg>
                </summary>
                <p className="max-w-2xl pb-6 text-base leading-7 text-ink-soft">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </Sheet>
  );
}
