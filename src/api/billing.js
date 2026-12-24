import { account, localStorageMode } from '../lib/appwrite';

export async function requestBilling(action, params = {}, signal) {
  if (localStorageMode) throw new Error('Billing requires a cloud account.');
  const { jwt } = await account.createJWT();
  const query = new URLSearchParams({ action, ...params });
  const response = await fetch('/api/billing?' + query, {
    method: ['checkout', 'portal'].includes(action) ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + jwt },
    cache: 'no-store',
    signal,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw new Error(
      result?.error || 'Billing is unavailable. Please try again.',
    );
  return result;
}

export function openStripe(url) {
  const target = new URL(url);
  if (
    target.protocol !== 'https:' ||
    !['checkout.stripe.com', 'billing.stripe.com'].includes(target.hostname)
  ) {
    throw new Error('Could not open Stripe. Please try again.');
  }
  window.location.assign(target.href);
}
