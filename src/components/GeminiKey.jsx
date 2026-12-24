import { useState } from 'react';
import { ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { getApiKey } from '../api/googleAi';

export default function GeminiKey({ draft, setDraft }) {
  const [visible, setVisible] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [message, setMessage] = useState('');
  const saved = Boolean(localStorage.getItem('gemini_api_key'));
  const source = saved
    ? 'Saved in browser'
    : getApiKey()
      ? 'App default'
      : 'No key set';

  function updateKey(value) {
    try {
      if (value) localStorage.setItem('gemini_api_key', value);
      else localStorage.removeItem('gemini_api_key');
      setMessage(value ? 'Key saved.' : 'Saved key removed.');
      setDraft('');
      setVisible(false);
      setConfirmRemove(false);
    } catch {
      setMessage('Could not change the key. Check your browser storage.');
    }
  }

  return (
    <section className='gemini-key'>
      <div className='key-heading'>
        <h3>Gemini API key</h3>
        <small>{source}</small>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.trim()) updateKey(draft.trim());
        }}
      >
        <div className='key-entry'>
          <input
            type={visible ? 'text' : 'password'}
            autoComplete='off'
            spellCheck={false}
            aria-label='Gemini API key'
            placeholder={
              saved ? 'Paste a replacement key' : 'Paste your API key'
            }
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setConfirmRemove(false);
              setMessage('');
            }}
          />
          <button
            type='button'
            className='icon'
            disabled={!draft}
            onClick={() => setVisible(!visible)}
            aria-label={visible ? 'Hide key' : 'Show key'}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <small>
          Only Gemini uses this key. All profiles in this browser share it.
        </small>
        <div className='key-actions'>
          <a
            href='https://aistudio.google.com/app/apikey'
            target='_blank'
            rel='noreferrer'
          >
            Get a key <ArrowUpRight />
          </a>
          {saved && !draft && !confirmRemove && (
            <button
              type='button'
              onClick={() => setConfirmRemove(true)}
            >
              Remove key
            </button>
          )}
          {confirmRemove ? (
            <>
              <button
                type='button'
                onClick={() => setConfirmRemove(false)}
              >
                Cancel
              </button>
              <button
                type='button'
                className='primary danger'
                onClick={() => updateKey('')}
              >
                Confirm removal
              </button>
            </>
          ) : (
            (!saved || draft) && (
              <button
                type='submit'
                className='primary'
                disabled={!draft.trim()}
              >
                Save key
              </button>
            )
          )}
        </div>
        {message && <small role='status'>{message}</small>}
      </form>
    </section>
  );
}
