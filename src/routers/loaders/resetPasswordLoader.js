import { redirect } from 'react-router-dom';
import loginLoader from './loginLoader';

export default async function resetPasswordLoader(args) {
  const destination = await loginLoader(args);
  if (destination) return destination;
  const params = new URL(args.request.url).searchParams;
  return params.get('userId') && params.get('secret')
    ? null
    : redirect('/reset-link');
}
