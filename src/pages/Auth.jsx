import { Form, Link, useActionData, useNavigation } from 'react-router-dom';
import { localStorageMode } from '../lib/appwrite';
import Landscape from '../components/Landscape';
import fox from '../assets/fox.svg';

const pages = {
  login: ['Welcome back', 'Sign in'],
  register: ['Create an account', 'Create account'],
  'reset-link': ['Forgot your password?', 'Send reset link'],
  'reset-password': ['Choose a new password', 'Reset password'],
};

export default function Auth({ page }) {
  const result = useActionData();
  const { state } = useNavigation();
  const [title, action] = pages[page];
  const login = page === 'login';
  const register = page === 'register';

  return (
    <main className='auth'>
      <title>{title + ' · FangAI'}</title>
      <Landscape />
      <div className='auth-card'>
        <Link
          className='brand'
          to='/'
        >
          <img
            src={fox}
            alt=''
          />
          FangAI
        </Link>
        <h1>{title}</h1>
        {localStorageMode && (
          <p>Local profiles and chats are stored in this browser only.</p>
        )}
        <Form method='post'>
          {register && (
            <label>
              Full name
              <input
                name='name'
                autoComplete='name'
                required
              />
            </label>
          )}
          {page !== 'reset-password' && (
            <label>
              Email address
              <input
                type='email'
                name='email'
                autoComplete='email'
                required
              />
            </label>
          )}
          {page !== 'reset-link' && (
            <label>
              {page === 'reset-password' ? 'New password' : 'Password'}
              <input
                type='password'
                name='password'
                autoComplete={login ? 'current-password' : 'new-password'}
                required
                minLength={login ? 1 : 8}
                placeholder={login ? '' : 'At least 8 characters'}
              />
            </label>
          )}
          {login && !localStorageMode && (
            <Link to='/reset-link'>Forgot password?</Link>
          )}
          {result?.message && (
            <p
              role='alert'
              className={result.ok ? '' : 'error'}
            >
              {result.message}
            </p>
          )}
          <button
            type='submit'
            className='primary'
            disabled={state !== 'idle'}
          >
            {state === 'idle' ? action : 'Please wait…'}
          </button>
        </Form>
        <Link to={login ? '/register' : '/login'}>
          {login ? 'Create an account' : 'Back to sign in'}
        </Link>
        {localStorageMode && <Link to='/'>Continue as guest</Link>}
      </div>
    </main>
  );
}
