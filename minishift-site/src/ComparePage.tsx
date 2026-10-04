import Button from './components/Button';
import Container from './components/Container';
import MobileTrialAction from './components/MobileTrialAction';
import SiteHeader from './components/SiteHeader';
import { primaryAction } from './config';
import {
  COMPARED_PRODUCTS,
  COMPARISON_ROWS,
  CORRECTIONS_EMAIL,
  FIT_GUIDANCE,
  MINISHIFT_FIT,
  NOT_STATED,
  PRICES_CHECKED_ON,
  type ComparedProduct,
  type ComparisonCell,
  type ComparisonRow,
} from './compare';
import Footer from './sections/Footer';

function CellContent({
  cell,
  product,
  row,
}: {
  cell: ComparisonCell;
  product: ComparedProduct;
  row: ComparisonRow;
}) {
  const muted = cell.text === NOT_STATED;
  const sources = cell.sources ?? [];
  return (
    <>
      <span className={muted ? 'italic text-ink-soft' : undefined}>
        {cell.text}
      </span>
      {sources.map((url, index) => (
        <span key={url}>
          {' '}
          <a
            href={url}
            className="whitespace-nowrap text-xs font-semibold text-signal underline hover:text-signal-dark"
            rel="noopener noreferrer"
            aria-label={`Source ${index + 1} of ${sources.length} for ${product.name}, ${row.label}`}
          >
            {sources.length > 1 ? `source ${index + 1}` : 'source'}
          </a>
        </span>
      ))}
    </>
  );
}

// A label column plus roughly 12rem per product keeps cells readable.
const TABLE_MIN_WIDTH_REM = 10 + COMPARED_PRODUCTS.length * 12;

export default function ComparePage() {
  const action = primaryAction();

  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-ink">
      <SiteHeader />
      <main>
        <section className="border-b border-ink/20 py-16 sm:py-20">
          <Container>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-signal">
              Compare rostering software
            </p>
            <h1 className="mt-5 max-w-5xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
              Minishift next to rostering software sold in Australia.
            </h1>
            <p className="mt-7 max-w-3xl text-lg leading-8 text-ink-soft">
              Each fact about another product comes from that vendor&rsquo;s own
              website and links to the page it came from. Prices were checked on{' '}
              {PRICES_CHECKED_ON}, as each vendor showed them that day. Where a
              vendor&rsquo;s pages did not say, the table says &ldquo;
              {NOT_STATED}&rdquo; rather than guess. Check the vendor&rsquo;s
              site before you decide, because prices and features change.
            </p>
          </Container>
        </section>

        <section className="bg-cream py-16 sm:py-20" aria-labelledby="fit">
          <Container>
            <h2
              id="fit"
              className="font-display text-4xl leading-[1.02] tracking-tight sm:text-5xl"
            >
              What Minishift is, and what it is not.
            </h2>
            <div className="mt-10 grid gap-8 border-t border-ink pt-8 md:grid-cols-3">
              {MINISHIFT_FIT.map((point) => (
                <article key={point.title}>
                  <h3 className="font-display text-2xl leading-tight">
                    {point.title}
                  </h3>
                  <p className="mt-3 text-base leading-7 text-ink-soft">
                    {point.detail}
                  </p>
                </article>
              ))}
            </div>
          </Container>
        </section>

        <section className="py-16 sm:py-20" aria-labelledby="table">
          <Container>
            <h2
              id="table"
              className="font-display text-4xl leading-[1.02] tracking-tight sm:text-5xl"
            >
              Side by side
            </h2>
            <p className="mt-4 max-w-3xl text-base leading-7 text-ink-soft">
              Prices checked on {PRICES_CHECKED_ON}. Prices are shown as each
              vendor publishes them: in Australian dollars unless marked US$,
              and excluding GST where the vendor says so. Scroll sideways to see
              every product.
            </p>
          </Container>
          {/* Wider than the page container so more products fit before the
              table has to scroll; it still scrolls inside its own box. */}
          <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-10">
            <div
              className="mt-8 overflow-x-auto border border-ink/30 bg-cream"
              tabIndex={0}
              role="region"
              aria-label="Comparison table, scrolls sideways"
            >
              <table
                className="w-full border-collapse text-left text-sm leading-6"
                style={{ minWidth: `${TABLE_MIN_WIDTH_REM}rem` }}
              >
                <caption className="sr-only">
                  Minishift compared with other rostering software, from each
                  vendor&rsquo;s own pages as seen on {PRICES_CHECKED_ON}
                </caption>
                <thead>
                  <tr className="border-b border-ink">
                    <th
                      scope="col"
                      className="sticky left-0 z-10 w-28 bg-cream p-3 text-xs font-bold sm:w-44 sm:p-4 sm:text-sm"
                    >
                      Checked {PRICES_CHECKED_ON}
                    </th>
                    {COMPARED_PRODUCTS.map((product) => (
                      <th
                        key={product.name}
                        scope="col"
                        className={`p-4 align-bottom font-display text-xl ${
                          product.isMinishift ? 'bg-moss-light' : ''
                        }`}
                      >
                        {product.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.id} className="border-b border-ink/20">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-cream p-3 align-top text-xs font-bold sm:p-4 sm:text-sm"
                      >
                        {row.label}
                      </th>
                      {COMPARED_PRODUCTS.map((product) => (
                        <td
                          key={product.name}
                          data-product={product.name}
                          className={`p-4 align-top ${
                            product.isMinishift ? 'bg-moss-light' : ''
                          }`}
                        >
                          <CellContent
                            cell={product.cells[row.id]}
                            product={product}
                            row={row}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section
          className="bg-cream py-16 sm:py-20"
          aria-labelledby="better-fit"
        >
          <Container>
            <h2
              id="better-fit"
              className="max-w-4xl font-display text-4xl leading-[1.02] tracking-tight sm:text-5xl"
            >
              When another product is the better fit.
            </h2>
            <div className="mt-10 border-t border-ink">
              {FIT_GUIDANCE.map((item) => (
                <article
                  key={item.need}
                  className="grid gap-3 border-b border-ink/25 py-6 sm:grid-cols-[0.8fr_1.2fr] sm:gap-8"
                >
                  <h3 className="font-display text-2xl leading-tight">
                    {item.need}
                  </h3>
                  <p className="max-w-2xl text-base leading-7 text-ink-soft">
                    {item.detail}
                  </p>
                </article>
              ))}
            </div>
          </Container>
        </section>

        <section className="py-16 sm:py-20" aria-labelledby="notes">
          <Container>
            <h2 id="notes" className="font-display text-3xl tracking-tight">
              About this comparison
            </h2>
            <ul className="mt-6 max-w-3xl list-disc space-y-3 pl-5 text-base leading-7 text-ink-soft">
              <li>
                Information about other products was taken from each
                vendor&rsquo;s own website on {PRICES_CHECKED_ON} and may have
                changed since. It is a summary, not the vendor&rsquo;s full
                terms.
              </li>
              <li>
                Minishift is a free early access build and is still being worked
                on, so what it includes may change.
              </li>
              <li>
                Product names and trademarks belong to their owners. Minishift
                is not affiliated with, or endorsed by, any other product named
                here.
              </li>
              <li>
                Spotted something wrong or out of date? Email{' '}
                <a
                  className="font-semibold text-signal underline"
                  href={`mailto:${CORRECTIONS_EMAIL}?subject=Minishift%20comparison%20correction`}
                >
                  {CORRECTIONS_EMAIL}
                </a>{' '}
                and it will be corrected.
              </li>
            </ul>
            <Button
              href={action.href}
              className="mt-10"
              label={action.ariaLabel}
            >
              {action.label}
            </Button>
          </Container>
        </section>
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
