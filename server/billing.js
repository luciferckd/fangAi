import Stripe from 'stripe';
import { authenticate, BillingError } from './appwrite.js';
import {
  checkout,
  customerFor,
  getPrice,
  subscriptionFor,
} from './subscriptions.js';

function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

function configuration(env) {
  const mode = env.STRIPE_SECRET_KEY?.match(/^(?:sk|rk)_(test|live)_/)?.[1];
  const prices = { month: env.STRIPE_PRO_MONTHLY_PRICE_ID };
  if (env.STRIPE_PRO_YEARLY_PRICE_ID)
    prices.year = env.STRIPE_PRO_YEARLY_PRICE_ID;
  const origin = URL.parse(env.BILLING_ORIGIN);
  if (
    !mode ||
    !origin ||
    !env.APPWRITE_API_KEY ||
    !env.VITE_APPWRITE_DATABASE_ID ||
    !env.VITE_APPWRITE_PROJECT_ID ||
    env.VITE_APPWRITE_PROJECT_ID === 'fang-ai' ||
    env.VITE_USE_LOCAL_MOCK === 'true' ||
    !Object.values(prices).every((id) => id?.startsWith('price_')) ||
    (mode === 'live' && env.STRIPE_LIVE_ENABLED !== 'true') ||
    (origin.protocol !== 'https:' &&
      !(
        mode === 'test' &&
        origin.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(origin.hostname)
      ))
  ) {
    throw new BillingError(
      503,
      'Subscriptions are not enabled on this workspace.',
    );
  }
  return { mode, origin: origin.origin, prices };
}

export async function handleBilling(
  request,
  env,
  { fetcher = fetch, client } = {},
) {
  try {
    const params = new URL(request.url).searchParams;
    const action = params.get('action') || 'status';
    const post = ['portal', 'checkout'].includes(action);
    if (
      (!post && !['status', 'export'].includes(action)) ||
      request.method !== (post ? 'POST' : 'GET')
    ) {
      return reply({ error: 'Unsupported billing request.' }, 405);
    }
    const { mode, origin, prices } = configuration(env);
    if (post && request.headers.get('origin') !== origin) {
      return reply(
        { error: 'Open billing from the configured FangAI site.' },
        403,
      );
    }
    const account = await authenticate(request, env, mode, fetcher);
    const stripe =
      client ??
      new Stripe(env.STRIPE_SECRET_KEY, {
        timeout: 8000,
        maxNetworkRetries: 1,
      });
    const interval = params.get('interval');
    if (action === 'checkout') {
      if (!Object.hasOwn(prices, interval))
        return reply({ error: 'Choose a billing interval.' }, 400);
      await getPrice(stripe, prices[interval], interval);
    }
    const customer = await customerFor(stripe, account, action === 'checkout');
    if (action === 'portal') {
      if (!customer) return reply({ error: 'No billing account found.' }, 404);
      const session = await stripe.billingPortal.sessions.create({
        customer,
        return_url: origin + '/?billing=portal',
      });
      return reply({ url: session.url });
    }

    const allowedPrices = [
      ...Object.values(prices),
      ...(env.STRIPE_PRO_PREVIOUS_PRICE_IDS || '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    ];
    if (action === 'checkout') {
      const url = await checkout(
        stripe,
        customer,
        account.reference,
        prices[interval],
        origin,
        allowedPrices,
      );
      return reply({ url });
    }
    const subscription = await subscriptionFor(stripe, customer, allowedPrices);
    if (action === 'export') {
      if (!subscription?.pro)
        return reply({ error: 'An active Pro subscription is required.' }, 403);
      const { title, chats } = await account.conversation(params.get('chat'));
      return reply({
        title,
        messages: chats.map(({ user_prompt, ai_response }) => ({
          question: user_prompt,
          answer: ai_response,
        })),
      });
    }
    const offers = subscription
      ? []
      : await Promise.all(
          Object.entries(prices).map(([period, id]) =>
            getPrice(stripe, id, period),
          ),
        );
    return reply({ mode, offers, subscription, canManage: Boolean(customer) });
  } catch (error) {
    if (error instanceof BillingError)
      return reply({ error: error.message }, error.status);
    if (error.type === 'StripeIdempotencyError')
      return reply(
        { error: 'A checkout is already starting. Refresh your plan.' },
        409,
      );
    console.error(
      'Billing request failed',
      error.type || error.name,
      error.requestId,
    );
    return reply({ error: 'Could not verify billing. Please try again.' }, 502);
  }
}
