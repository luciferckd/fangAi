import { createHash } from 'node:crypto';
import { Query } from 'appwrite';

export class BillingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function authenticate(request, env, mode, fetcher) {
  const jwt = request.headers
    .get('authorization')
    ?.match(/^Bearer (\S+)$/)?.[1];
  const unauthorized = () =>
    new BillingError(401, 'Sign in again to access billing.');
  if (!jwt) throw unauthorized();

  const project = env.VITE_APPWRITE_PROJECT_ID;
  const base = env.VITE_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1';
  const documents =
    '/databases/' +
    encodeURIComponent(env.VITE_APPWRITE_DATABASE_ID) +
    '/collections/';
  const customers = documents + 'billing_customers/documents';

  // Only the private customer mapping uses the service key. Chat reads
  // always use the caller's JWT, so Appwrite enforces document permissions.
  async function api(path, { service = false, body } = {}) {
    return fetcher(base + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'X-Appwrite-Project': project,
        ...(service
          ? { 'X-Appwrite-Key': env.APPWRITE_API_KEY }
          : { 'X-Appwrite-JWT': jwt }),
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
  }

  const response = await api('/account');
  if (response.status === 401 || response.status === 403) throw unauthorized();
  if (!response.ok) throw new Error('Account lookup failed');
  const user = await response.json();
  const created = Date.parse(user.$createdAt);
  if (!user.$id || !user.status || !Number.isFinite(created))
    throw unauthorized();

  // Separate test and live customers, including when a deleted user ID is reused.
  const reference = createHash('sha256')
    .update(JSON.stringify([mode, project, user.$id, created]))
    .digest('hex')
    .slice(0, 32);

  async function lookup() {
    const result = await api(customers + '/' + reference, { service: true });
    if (
      result.status === 404 &&
      ['document_not_found', 'row_not_found'].includes(
        (await result.json()).type,
      )
    )
      return null;
    if (!result.ok) throw new Error('Customer lookup failed');
    const { customerId } = await result.json();
    if (!customerId?.startsWith('cus_'))
      throw new Error('Invalid customer mapping');
    return customerId;
  }

  async function linkCustomer(customerId) {
    const result = await api(customers, {
      service: true,
      body: { documentId: reference, data: { customerId }, permissions: [] },
    });
    if (result.status === 409 && (await lookup()) === customerId) return;
    if (!result.ok) throw new Error('Could not save customer');
  }

  async function conversation(id) {
    const missing = () => new BillingError(404, 'This chat is unavailable.');
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id || '')) throw missing();
    const query = new URLSearchParams({
      'queries[0]': Query.select(['*', 'chats.*']),
    });
    const result = await api(
      documents + 'conversation/documents/' + id + '?' + query,
    );
    if (!result.ok) throw missing();
    const chat = await result.json();
    if (chat.user_id !== user.$id || !Array.isArray(chat.chats))
      throw missing();
    return chat;
  }

  return { reference, lookup, linkCustomer, conversation };
}
