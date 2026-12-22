import { redirect } from 'react-router-dom';
import { account, localStorageMode } from '../../lib/appwrite';

export default async function loginLoader({ request }) {
  if (localStorageMode && new URL(request.url).pathname.startsWith('/reset-')) {
    return redirect('/login');
  }
  const user = await account.get().catch(() => null);
  return user ? redirect('/') : null;
}
