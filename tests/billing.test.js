import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import { handleBilling } from '../server/billing.js';
import { serializeChat } from '../src/lib/exports.js';

const config = {
  BILLING_ORIGIN: 'https://fang.example',
  VITE_APPWRITE_PROJECT_ID: 'project',
  VITE_APPWRITE_DATABASE_ID: 'db',
  APPWRITE_API_KEY: 'service-test-key',
  STRIPE_SECRET_KEY: 'sk_test_example',
  STRIPE_PRO_MONTHLY_PRICE_ID: 'price_month',
  STRIPE_PRO_YEARLY_PRICE_ID: 'price_year',
};

function subscription(status, price = 'price_month') {
  return {
    status,
    collection_method: 'charge_automatically',
    items: {
      data: [
        {
          price: { id: price, recurring: { interval: 'month' } },
          current_period_end: 2000000000,
        },
      ],
    },
  };
}

// Exercise Stripe's real request encoding and pagination without network traffic.
function fixture() {
  const state = { calls: [], subscriptions: [], owner: 'alice', sessions: [] };
  async function fetcher(url, opts) {
    const service = url.includes('billing_customers');
    assert.equal(opts.headers['X-Appwrite-Project'], 'project');
    assert.equal(
      opts.headers['X-Appwrite-Key'],
      service ? config.APPWRITE_API_KEY : undefined,
    );
    assert.equal(
      opts.headers['X-Appwrite-JWT'],
      service ? undefined : 'alice-token',
    );
    if (url.endsWith('/account')) {
      return Response.json({
        $id: 'alice',
        $createdAt: '2026-03-12T10:35:20.000Z',
        status: true,
      });
    }
    if (service && opts.method === 'POST') {
      const record = JSON.parse(opts.body);
      assert.deepEqual(record.permissions, []);
      assert.equal(record.documentId, state.reference);
      state.mapping = record.data;
      return Response.json(state.mapping, { status: 201 });
    }
    if (service) {
      if (!state.mapping)
        return Response.json({ type: 'document_not_found' }, { status: 404 });
      assert.ok(url.endsWith('/' + state.reference));
      return Response.json(state.mapping);
    }
    const chatUrl = new URL(url);
    assert.ok(chatUrl.pathname.endsWith('/conversation/documents/chat1'));
    assert.deepEqual(JSON.parse(chatUrl.searchParams.get('queries[0]')), {
      method: 'select',
      values: ['*', 'chats.*'],
    });
    return Response.json({
      title: 'My chat',
      user_id: state.owner,
      chats: [{ $id: 'message', user_prompt: 'Hello', ai_response: 'Hi!' }],
    });
  }
  const httpClient = Stripe.createFetchHttpClient(async (url, opts) => {
    const { pathname, searchParams } = new URL(url);
    const params = new URLSearchParams(opts.body);
    const key = new Headers(opts.headers).get('idempotency-key');
    const route = opts.method + ' ' + pathname;
    state.calls.push({ route, params, searchParams, key });
    if (pathname.startsWith('/v1/prices/')) {
      const interval = pathname.split('_').at(-1);
      return Response.json({
        active: true,
        billing_scheme: 'per_unit',
        unit_amount: interval === 'month' ? 500 : 5000,
        currency: 'usd',
        recurring: { interval, interval_count: 1, usage_type: 'licensed' },
      });
    }
    if (route === 'POST /v1/customers') {
      state.reference = params.get('metadata[fang_account]');
      return Response.json({ id: 'cus_alice' });
    }
    if (route === 'GET /v1/customers/cus_alice') {
      return Response.json({
        id: 'cus_alice',
        metadata: { fang_account: state.reference },
      });
    }
    if (route === 'GET /v1/subscriptions') {
      assert.equal(searchParams.get('customer'), 'cus_alice');
      return Response.json({
        object: 'list',
        data: state.subscriptions,
        has_more: false,
      });
    }
    if (route === 'GET /v1/checkout/sessions') {
      return Response.json({
        object: 'list',
        data: state.sessions,
        has_more: false,
      });
    }
    if (route === 'POST /v1/checkout/sessions') {
      const session = {
        id: 'cs_1',
        url: 'https://checkout.stripe.com/test',
        status: 'open',
        metadata: { fang_price: params.get('metadata[fang_price]') },
      };
      state.sessions = [session];
      return Response.json(session);
    }
    if (route === 'POST /v1/checkout/sessions/cs_1/expire') {
      state.sessions[0].status = 'expired';
      return Response.json(state.sessions[0]);
    }
    if (route === 'POST /v1/billing_portal/sessions') {
      return Response.json({ url: 'https://billing.stripe.com/test' });
    }
    throw new Error('Unexpected Stripe call ' + route);
  });
  const client = new Stripe(config.STRIPE_SECRET_KEY, {
    httpClient,
    maxNetworkRetries: 0,
  });
  state.request = async (
    query = 'status',
    { env, method, origin, token } = {},
  ) => {
    const request = new Request(
      config.BILLING_ORIGIN + '/api/billing?action=' + query,
      {
        method: method || (/^(checkout|portal)/.test(query) ? 'POST' : 'GET'),
        headers: {
          origin: origin || config.BILLING_ORIGIN,
          authorization: token ?? 'Bearer alice-token',
        },
      },
    );
    const response = await handleBilling(
      request,
      { ...config, ...env },
      { fetcher, client },
    );
    assert.match(response.headers.get('cache-control'), /no-store/);
    return { status: response.status, data: await response.json() };
  };
  return state;
}

test('billing fails closed for invalid credentials, cross-site requests and local accounts', async () => {
  const { request, calls } = fixture();
  assert.equal((await request('status', { token: '' })).status, 401);
  assert.equal((await request('checkout', { method: 'GET' })).status, 405);
  assert.equal(
    (await request('checkout', { origin: 'https://other.example' })).status,
    403,
  );
  for (const env of [
    { VITE_USE_LOCAL_MOCK: 'true' },
    { STRIPE_SECRET_KEY: 'sk_live_example' },
    { APPWRITE_API_KEY: '' },
  ]) {
    assert.equal((await request('status', { env })).status, 503);
  }
  assert.equal(
    (
      await request('checkout&interval=year', {
        env: { STRIPE_PRO_YEARLY_PRICE_ID: '' },
      })
    ).status,
    400,
  );
  assert.equal((await request('checkout&interval=toString')).status, 400);
  assert.equal((await request('portal&customer=cus_other')).status, 404);
  assert.equal(calls.length, 0);
});

test('Stripe sets recurring offers, checkout ownership, redirect URLs and retry behavior', async () => {
  const state = fixture();
  const { request, calls } = state;
  const { data } = await request();
  assert.equal(data.mode, 'test');
  assert.deepEqual(
    data.offers.map((p) => p.amount),
    [500, 5000],
  );
  assert.equal(data.subscription, null);
  assert.equal(calls.length, 2);
  const result = await request(
    'checkout&interval=month&price=price_other&customer=cus_other',
  );
  assert.equal(result.data.url, 'https://checkout.stripe.com/test');
  const { params, key } = calls.at(-1);
  assert.ok(key);
  assert.equal(params.get('customer'), 'cus_alice');
  assert.equal(params.get('line_items[0][price]'), 'price_month');
  assert.equal(params.get('mode'), 'subscription');
  assert.equal(
    params.get('success_url'),
    config.BILLING_ORIGIN + '/?billing=success',
  );
  assert.equal(
    params.get('cancel_url'),
    config.BILLING_ORIGIN + '/?billing=cancel',
  );
  assert.equal(
    (await request('checkout&interval=month')).data.url,
    result.data.url,
  );
  assert.equal(
    calls.filter((c) => c.route === 'POST /v1/checkout/sessions').length,
    1,
  );
  await request('checkout&interval=year');
  assert.equal(calls.at(-2).route, 'POST /v1/checkout/sessions/cs_1/expire');
  assert.equal(calls.at(-1).params.get('line_items[0][price]'), 'price_year');
  assert.notEqual(calls.at(-1).key, key);
  assert.equal(calls.filter((c) => c.route === 'POST /v1/customers').length, 1);
});

test('paid status is rechecked for exports, plan management and duplicate checkout', async () => {
  const state = fixture();
  const { request, calls } = state;
  await request('checkout&interval=month');
  const download = 'export&chat=chat1&billing=success';
  assert.equal((await request(download)).status, 403);
  state.sessions[0].status = 'complete';
  state.subscriptions = [
    { ...subscription('active'), cancel_at_period_end: true },
  ];
  const { data } = await request();
  assert.equal(data.subscription.pro, true);
  assert.equal(data.subscription.ending, true);
  assert.equal(data.subscription.date, 2000000000);
  assert.equal((await request('checkout&interval=year')).status, 409);
  assert.equal((await request('portal&customer=cus_other')).status, 200);
  assert.equal(calls.at(-1).params.get('customer'), 'cus_alice');
  const exported = (await request(download)).data;
  assert.deepEqual(exported, {
    title: 'My chat',
    messages: [{ question: 'Hello', answer: 'Hi!' }],
  });
  assert.deepEqual(JSON.parse(serializeChat(exported, 'json')), exported);
  assert.match(serializeChat(exported, 'md'), /## FangAI\n\nHi!/);
  state.owner = 'bob';
  assert.equal((await request(download)).status, 404);
  assert.equal((await request('export&chat=..')).status, 404);
  for (const sub of [
    subscription('past_due'),
    subscription('unpaid'),
    subscription('incomplete'),
    subscription('active', 'price_other'),
    { ...subscription('active'), pause_collection: {} },
  ]) {
    state.subscriptions = [sub];
    assert.equal((await request(download)).status, 403);
    assert.equal((await request('checkout&interval=year')).status, 409);
  }
  state.subscriptions = [subscription('canceled')];
  assert.equal((await request(download)).status, 403);
  assert.equal((await request('checkout&interval=month')).status, 200);
});

test('previous prices preserve access but are never offered for sale', async () => {
  const state = fixture();
  const env = { STRIPE_PRO_PREVIOUS_PRICE_IDS: 'price_old, price_legacy' };
  const { data } = await state.request('status', { env });
  assert.equal(data.offers.length, 2);
  await state.request('checkout&interval=month');
  state.subscriptions = [subscription('active', 'price_legacy')];
  assert.equal((await state.request('export&chat=chat1')).status, 403);
  assert.equal((await state.request('export&chat=chat1', { env })).status, 200);
});
