import { BillingError } from './appwrite.js';

export async function getPrice(stripe, id, interval) {
  const price = await stripe.prices.retrieve(id);
  if (
    !price.active ||
    price.recurring?.interval !== interval ||
    price.recurring.interval_count !== 1 ||
    price.recurring.usage_type !== 'licensed' ||
    price.billing_scheme !== 'per_unit' ||
    !Number.isSafeInteger(price.unit_amount) ||
    price.unit_amount <= 0 ||
    price.transform_quantity
  ) {
    throw new Error('Expected a fixed, recurring Pro price');
  }
  return { interval, amount: price.unit_amount, currency: price.currency };
}

export async function customerFor(stripe, account, create) {
  const id = await account.lookup();
  if (id) {
    const customer = await stripe.customers.retrieve(id);
    if (
      customer.deleted ||
      customer.metadata?.fang_account !== account.reference
    ) {
      throw new Error('Customer mismatch');
    }
    return id;
  }
  if (!create) return null;
  const customer = await stripe.customers.create(
    { metadata: { fang_account: account.reference } },
    { idempotencyKey: 'fang-customer-' + account.reference },
  );
  await account.linkCustomer(customer.id);
  return customer.id;
}

// Stripe is the source of truth. Never grant access from a browser redirect
// or maintain a second copy of subscription state that could get out of sync.
export async function subscriptionFor(stripe, customer, prices) {
  if (!customer) return null;
  const subscriptions = stripe.subscriptions.list({
    customer,
    status: 'all',
    limit: 20,
  });
  let blocked = null;
  for await (const sub of subscriptions) {
    if (['canceled', 'incomplete_expired'].includes(sub.status)) continue;
    const item = sub.items.data.find(({ price }) => prices.includes(price.id));
    const status = sub.pause_collection ? 'paused' : sub.status;
    const pro =
      Boolean(item) &&
      ['active', 'trialing'].includes(status) &&
      sub.collection_method === 'charge_automatically';
    const state = {
      pro,
      status,
      interval: item?.price.recurring?.interval,
      ending: Boolean(sub.cancel_at_period_end || sub.cancel_at),
      date:
        sub.cancel_at ||
        (status === 'trialing' ? sub.trial_end : item?.current_period_end),
    };
    if (pro) return state;
    // A delinquent, paused or unrecognized subscription goes to the portal
    // for resolution instead of starting a second subscription.
    blocked = state;
  }
  return blocked;
}

export async function checkout(
  stripe,
  customer,
  reference,
  price,
  origin,
  allowedPrices,
) {
  const sessions = await stripe.checkout.sessions.list({ customer, limit: 1 });
  const last = sessions.data[0];
  // Read the subscription after the session. A checkout that completed in
  // another tab must not be treated as an invitation to subscribe again.
  if (await subscriptionFor(stripe, customer, allowedPrices)) {
    throw new BillingError(
      409,
      'You already have a subscription. Open billing to manage it.',
    );
  }
  if (last?.status === 'open') {
    if (last.metadata?.fang_price === price && last.url) return last.url;
    await stripe.checkout.sessions.expire(last.id);
  }

  const session = await stripe.checkout.sessions.create(
    {
      mode: 'subscription',
      customer,
      client_reference_id: reference,
      line_items: [{ price, quantity: 1 }],
      metadata: { fang_price: price },
      subscription_data: { metadata: { fang_account: reference } },
      success_url: origin + '/?billing=success',
      cancel_url: origin + '/?billing=cancel',
    },
    {
      // Concurrent requests for the same customer must agree on one session.
      idempotencyKey: 'fang-checkout-' + customer + '-' + (last?.id || 'first'),
    },
  );
  if (!session.url)
    throw new BillingError(502, 'Checkout is unavailable. Please retry.');
  return session.url;
}
