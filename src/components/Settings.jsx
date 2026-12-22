import { useState } from 'react';
import { Link, useLoaderData, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { account, localStorageMode } from '../lib/appwrite';
import { useSnackbar } from '../hooks/useSnackbar';
import Dialog from './Dialog';

export default function Settings({ close }) {
  const { user } = useLoaderData();
  const navigate = useNavigate();
  const { showSnackbar } = useSnackbar();
  const [key, setKey] = useState(localStorage.getItem('gemini_api_key') || '');

  function save(event) {
    event.preventDefault();
    if (key.trim()) localStorage.setItem('gemini_api_key', key.trim());
    else localStorage.removeItem('gemini_api_key');
    close();
    showSnackbar({ message: 'Settings saved' });
  }

  async function signOut() {
    await account.deleteSession('current');
    navigate('/login');
  }

  return (
    <Dialog
      title='Settings'
      close={close}
    >
      <div className='profile-summary'>
        <div>
          <strong>{user.name}</strong>
          <small>
            {localStorageMode
              ? 'Chats are saved in this browser.'
              : 'Chats are saved to Appwrite.'}
          </small>
        </div>
        {user.guest ? (
          <Link to='/login'>Sign in</Link>
        ) : (
          <button onClick={signOut}>
            <LogOut />
            Sign out
          </button>
        )}
      </div>
      <form onSubmit={save}>
        <label>
          Gemini API key
          <input
            type='password'
            autoComplete='off'
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder='Optional for cloud mode'
          />
        </label>
        <p>
          Saved in this browser across profiles. Leave blank to clear your key
          and use any configured default. Local mode does not use a key.
        </p>
        <div className='actions'>
          <a
            href='https://aistudio.google.com/app/apikey'
            target='_blank'
            rel='noreferrer'
          >
            Get a Gemini key
          </a>
          <button
            type='submit'
            className='primary'
          >
            Save settings
          </button>
        </div>
      </form>
    </Dialog>
  );
}
