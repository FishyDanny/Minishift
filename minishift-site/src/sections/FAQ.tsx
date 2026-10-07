import Section from '../components/Section';
import { FAQS } from '../content';

export default function FAQ() {
  return (
    <Section id="faq" label="Before you try it" tone="band">
      <h2 className="max-w-[26ch] text-[clamp(1.75rem,1.3rem+1.4vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.02em]">
        Questions an Australian operator should ask.
      </h2>
      <p className="mt-6 max-w-[40rem] text-[1.1875rem] leading-[1.65] text-ink-2">
        Plain answers, including where the current product stops.
      </p>
      <div className="mt-10 border-t border-line-strong">
        {FAQS.map((faq) => (
          <details
            key={faq.question}
            className="group border-b border-line-strong"
            open={faq.scopeLimit === true ? true : undefined}
          >
            <summary className="-mx-2 flex cursor-pointer list-none items-start justify-between gap-6 rounded-[4px] px-2 py-5 text-left text-[1.125rem] font-semibold leading-[1.35] tracking-[-0.005em]">
              <span>{faq.question}</span>
              <svg
                className="mt-[0.2rem] h-5 w-5 flex-none text-ink-3"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 10h12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  className="origin-center transition-transform duration-150 group-open:scale-y-0"
                  d="M10 4v12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </summary>
            <p className="m-0 max-w-[42rem] pb-6 pr-10 text-base leading-7 text-ink-2">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </Section>
  );
}
