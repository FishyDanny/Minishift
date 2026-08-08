/**
 * Create the Stripe products and prices this app expects, and print the env
 * vars to paste into .env.prod.
 *
 * Run once, after the Stripe account exists:
 *
 *   STRIPE_SECRET_KEY=sk_test_... npx ts-node scripts/stripe-bootstrap.ts
 *
 * Use a TEST key first. The printed price IDs differ between test and live
 * mode, so whichever mode you bootstrap is the mode the backend must run in.
 *
 * Why a script rather than the dashboard: the price IDs are copied by hand into
 * env vars, and a single transposed character produces a checkout that 500s
 * only when a real customer clicks Subscribe. This prints them in the exact
 * shape the env file wants.
 *
 * Idempotent. It looks for existing products by the metadata tag below rather
 * than by name, so re-running does not create duplicates and renaming a product
 * in the dashboard does not orphan it. Prices are immutable in Stripe -- to
 * change an amount you create a new price and repoint the env var, which is why
 * this reuses a matching price rather than trying to edit one.
 *
 * Dev and setup only. It is excluded from the production image via
 * tsconfig.build.json, same as seed-demo.ts.
 */

import Stripe from 'stripe';

const TAG = 'minishift-tier';

interface TierSpec {
  /** Matches the `tier` values in stripe.service.ts and the env var names. */
  tier: 'small' | 'pro';
  productName: string;
  /** Cents. AUD. Mirrors docs/PRICING.md §1. */
  amount: number;
  envVar: string;
  description: string;
}

const TIERS: TierSpec[] = [
  {
    tier: 'small',
    productName: 'Minishift Small',
    amount: 2900,
    envVar: 'STRIPE_SMALL_PRICE_ID',
    description: 'A single venue, up to 25 staff.',
  },
  {
    tier: 'pro',
    productName: 'Minishift Pro',
    amount: 6900,
    envVar: 'STRIPE_PRO_PRICE_ID',
    description: 'Up to 100 staff, plus the HR module.',
  },
];

// Premium is deliberately absent. The Monitor module cannot be sold until the
// Privacy Act / Surveillance Devices Act sign-off lands (ROADMAP.md M4), and a
// price sitting in the dashboard is an invitation to wire it up early.

const CURRENCY = 'aud';

async function findProduct(
  stripe: Stripe,
  tier: string,
): Promise<Stripe.Product | null> {
  // search() is not available on every account tier, so page the list instead.
  for await (const product of stripe.products.list({ limit: 100 })) {
    if (product.metadata?.[TAG] === tier && product.active) return product;
  }
  return null;
}

async function findPrice(
  stripe: Stripe,
  productId: string,
  amount: number,
): Promise<Stripe.Price | null> {
  for await (const price of stripe.prices.list({
    product: productId,
    active: true,
    limit: 100,
  })) {
    if (
      price.unit_amount === amount &&
      price.currency === CURRENCY &&
      price.recurring?.interval === 'month'
    ) {
      return price;
    }
  }
  return null;
}

async function bootstrapTier(
  stripe: Stripe,
  spec: TierSpec,
): Promise<{ envVar: string; priceId: string }> {
  let product = await findProduct(stripe, spec.tier);
  if (product) {
    console.log(`  product exists: ${product.name} (${product.id})`);
  } else {
    product = await stripe.products.create({
      name: spec.productName,
      description: spec.description,
      metadata: { [TAG]: spec.tier },
    });
    console.log(`  product created: ${product.name} (${product.id})`);
  }

  let price = await findPrice(stripe, product.id, spec.amount);
  if (price) {
    console.log(`  price exists:   ${price.id}`);
  } else {
    price = await stripe.prices.create({
      product: product.id,
      unit_amount: spec.amount,
      currency: CURRENCY,
      recurring: { interval: 'month' },
      metadata: { [TAG]: spec.tier },
    });
    console.log(`  price created:  ${price.id}`);
  }

  return { envVar: spec.envVar, priceId: price.id };
}

async function main(): Promise<void> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error(
      'STRIPE_SECRET_KEY is unset.\n' +
        'Run: STRIPE_SECRET_KEY=sk_test_... npx ts-node scripts/stripe-bootstrap.ts',
    );
    process.exit(1);
  }

  const mode = key.startsWith('sk_live_') ? 'LIVE' : 'test';
  console.log(`Bootstrapping Minishift products in ${mode} mode.\n`);

  const stripe = new Stripe(key);
  const results: Array<{ envVar: string; priceId: string }> = [];

  for (const spec of TIERS) {
    console.log(
      `${spec.productName} — $${(spec.amount / 100).toFixed(2)}/mo AUD`,
    );
    results.push(await bootstrapTier(stripe, spec));
    console.log('');
  }

  console.log('Paste into .env.prod:\n');
  for (const { envVar, priceId } of results) {
    console.log(`${envVar}=${priceId}`);
  }

  console.log(
    '\nStill to set by hand:\n' +
      '  STRIPE_SECRET_KEY      the key you just used\n' +
      '  STRIPE_WEBHOOK_SECRET  from the webhook endpoint you create\n' +
      '  APP_URL                the Vercel origin, NOT the backend host\n' +
      '\nAll five must be set together or the backend refuses to boot; see\n' +
      'docs/DEPLOY.md §2.4. Point the webhook at the backend directly rather\n' +
      'than through the Vercel proxy -- docs/PRICING.md §3 explains why.',
  );
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
