import { useEffect, useRef, useState } from 'react';
import { useLoaderData } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  CreditCard,
  Download,
  FileJson,
  FileText,
  LoaderCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { openStripe, requestBilling } from '../api/billing';
import { localStorageMode } from '../lib/appwrite';
import { downloadChat } from '../lib/exports';
import './Billing.css';

const preview = {
  mode: 'preview',
  offers: [
    { interval: 'month', amount: 29900, currency: 'inr' },
    { interval: 'year', amount: 299000, currency: 'inr' },
  ],
};
const sample = {
  title: 'Example chat',
  messages: [
    {
      question: 'Suggest a writing exercise for this morning.',
      answer:
        'Look out the window and describe one detail in three different ways. Try a sentence, a question and a line of dialogue.',
    },
  ],
};

const period = { month: 'Monthly', year: 'Yearly' };

function priceText({ amount, currency }) {
  // Stripe charges UGX and ISK in hundredths for backwards compatibility.
  const zeroDecimal =
    'bif clp djf gnf jpy kmf krw mga pyg rwf vnd vuv xaf xof xpf'.split(' ');
  const value = zeroDecimal.includes(currency) ? amount : amount / 100;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  }).format(value);
}

function SubscriptionStatus({ subscription }) {
  if (!subscription.pro)
    return (
      <p role='status'>
        Pro is unavailable while your subscription needs attention. Open the
        Stripe portal to review your plan and payment details.
      </p>
    );
  const label = subscription.ending
    ? 'Access ends'
    : subscription.status === 'trialing'
      ? 'Trial ends'
      : 'Renews';
  return (
    <p>
      {period[subscription.interval]} plan
      {subscription.date &&
        ' · ' +
          label +
          ' ' +
          new Date(subscription.date * 1000).toLocaleDateString(undefined, {
            dateStyle: 'medium',
          })}
    </p>
  );
}

function ExportOptions({ sampleOnly, chat, busy, run }) {
  if (!sampleOnly && !chat)
    return <p>Open a saved chat to export it as Markdown or JSON.</p>;
  return (
    <div className='export-options'>
      <strong>{sampleOnly ? 'Download a sample' : 'Export this chat'}</strong>
      <div>
        {['md', 'json'].map((format) => (
          <button
            key={format}
            disabled={busy}
            onClick={() => run('export', format)}
          >
            {format === 'md' ? (
              <>
                <FileText />
                Markdown
              </>
            ) : (
              <>
                <FileJson />
                JSON
              </>
            )}
            <Download />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Billing({ result, interval, onIntervalChange }) {
  const { conversation } = useLoaderData();
  const [data, setData] = useState(localStorageMode ? preview : null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const operation = useRef(null);

  useEffect(() => () => operation.current?.abort(), []);

  useEffect(() => {
    if (localStorageMode) return;
    const controller = new AbortController();
    const { signal } = controller;
    setError('');
    setData(null);
    requestBilling('status', {}, signal)
      .then((value) => {
        if (!signal.aborted) setData(value);
      })
      .catch((err) => {
        if (!signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [revision]);

  const subscription = data?.subscription;
  const offer =
    data?.offers.find((item) => item.interval === interval) ?? data?.offers[0];
  const pending = result === 'success' && !subscription && !localStorageMode;

  async function run(action, format) {
    if (operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    const { signal } = controller;
    setBusy(true);
    setError('');
    try {
      if (action === 'export') {
        const chat = localStorageMode
          ? sample
          : await requestBilling('export', { chat: conversation.$id }, signal);
        signal.throwIfAborted();
        downloadChat(chat, format);
      } else {
        const options =
          action === 'checkout' ? { interval: offer.interval } : {};
        const { url } = await requestBilling(action, options, signal);
        signal.throwIfAborted();
        openStripe(url);
      }
    } catch (err) {
      if (!signal.aborted) setError(err.message);
    } finally {
      operation.current = null;
      setBusy(false);
    }
  }

  return (
    <>
      {!data && !error && (
        <div
          className='progress'
          role='status'
        >
          <LoaderCircle /> Checking your plan…
        </div>
      )}
      {data && (
        <div className='billing'>
          {data.mode !== 'live' && (
            <p className='billing-notice'>
              {localStorageMode
                ? 'Plan preview · Prices are examples. Checkout requires a cloud account.'
                : 'Stripe test mode · No real charges.'}
            </p>
          )}
          {result === 'cancel' && !subscription && !localStorageMode && (
            <p role='status'>Checkout canceled. Your plan hasn’t changed.</p>
          )}
          {pending && (
            <p role='status'>
              Waiting for Stripe to confirm your subscription. Refresh your plan
              in a moment.
            </p>
          )}
          {!subscription && !pending && (
            <div className='free-plan'>
              <span>
                <strong>Free</strong> <small>Current plan</small>
              </span>
              <p>Local AI, chat history and the prompt library.</p>
            </div>
          )}
          <section className='pro-plan'>
            <div className='plan-heading'>
              <Sparkles />
              <h3>FangAI Pro</h3>
              {subscription && (
                <small>
                  {subscription.pro ? 'Current plan' : 'Needs attention'}
                </small>
              )}
            </div>
            {subscription ? (
              <SubscriptionStatus subscription={subscription} />
            ) : (
              !pending &&
              offer && (
                <div className='offer'>
                  <strong>
                    {priceText(offer)}
                    <span> / {offer.interval}</span>
                  </strong>
                  {data.offers.length > 1 && (
                    <div
                      className='period-switch'
                      aria-label='Billing frequency'
                      role='group'
                    >
                      {data.offers.map(({ interval: choice }) => (
                        <button
                          key={choice}
                          aria-pressed={choice === offer.interval}
                          disabled={busy}
                          onClick={() => onIntervalChange(choice)}
                        >
                          {period[choice]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
            {!subscription && !pending && (
              <ul>
                <li>
                  <Check />
                  Everything in Free
                </li>
                <li>
                  <Check />
                  Markdown exports for your notes
                </li>
                <li>
                  <Check />
                  JSON downloads for chat backups
                </li>
              </ul>
            )}
            {(localStorageMode || subscription?.pro) && (
              <ExportOptions
                sampleOnly={localStorageMode}
                chat={conversation}
                busy={busy}
                run={run}
              />
            )}
            {!localStorageMode && !pending && !subscription && offer && (
              <>
                <button
                  className='primary'
                  disabled={busy}
                  onClick={() => run('checkout')}
                >
                  <CreditCard />
                  Continue to Stripe
                  <ArrowUpRight />
                </button>
                <small>
                  Renews every {offer.interval} until canceled. Review your
                  total at checkout.
                </small>
              </>
            )}
          </section>
          {data.canManage && (
            <button
              className='manage-billing'
              disabled={busy}
              onClick={() => run('portal')}
            >
              <CreditCard />
              Manage billing
              <ArrowUpRight />
            </button>
          )}
          {busy && (
            <div
              className='progress'
              role='status'
            >
              <LoaderCircle />
              Please wait…
            </div>
          )}
        </div>
      )}
      {error && (
        <p
          role='alert'
          className='billing-error'
        >
          {error}
        </p>
      )}
      {(error || pending) && (
        <button
          className='refresh-plan'
          disabled={busy}
          onClick={() => setRevision(revision + 1)}
        >
          <RefreshCw />
          Refresh plan
        </button>
      )}
    </>
  );
}
