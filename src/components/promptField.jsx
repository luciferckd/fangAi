import { useLayoutEffect, useRef } from 'react';
import { ArrowUp, Dices, Paperclip, Square } from 'lucide-react';
import { useSnackbar } from '../hooks/useSnackbar';
import { usePreferences } from '../hooks/usePreferences';
import prompts from '../data/prompts.json';

export default function PromptField({ chat, input, submit, insert }) {
  const { draft, setDraft, pending, error, stop } = chat;
  const busy = Boolean(pending);
  const file = useRef(null);
  const { showSnackbar } = useSnackbar();
  const { enterToSend } = usePreferences();

  useLayoutEffect(() => {
    const field = input.current;
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + 'px';
  }, [draft, busy, input]);

  async function attach(event) {
    const attachment = event.target.files[0];
    event.target.value = '';
    if (!attachment) return;
    if (attachment.size > 16 * 1024)
      return showSnackbar({
        message: 'Choose a text file smaller than 16 KB.',
      });
    try {
      const text = await attachment.text();
      if (!text.trim() || text.includes('\0')) throw new Error();
      insert(attachment.name + '\n' + text);
    } catch {
      showSnackbar({ message: 'Choose a readable text file.' });
    }
  }

  function surprise() {
    const available = prompts.filter(({ prompt }) => !draft.includes(prompt));
    if (available.length)
      insert(available[Math.floor(Math.random() * available.length)].prompt);
  }

  return (
    <>
      {error && !pending && (
        <p
          role='alert'
          className='error'
        >
          {error}
        </p>
      )}
      <form
        className='composer'
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          ref={input}
          aria-label='Message FangAI'
          placeholder={
            pending ? 'Generating a response…' : 'Ask FangAI anything…'
          }
          value={pending ? '' : draft}
          rows={2}
          disabled={Boolean(pending)}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              (enterToSend || e.ctrlKey || e.metaKey) &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              if (draft.trim()) submit();
            }
          }}
        />
        <div className='tools'>
          <input
            type='file'
            accept='text/*,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py'
            hidden
            ref={file}
            onChange={attach}
          />
          <button
            type='button'
            disabled={Boolean(pending)}
            className='icon attach'
            title='Insert a text file'
            aria-label='Insert a text file'
            onClick={() => file.current.click()}
          >
            <Paperclip />
          </button>
          <button
            type='button'
            disabled={Boolean(pending)}
            className='surprise'
            onClick={surprise}
          >
            <Dices />
            Surprise me
          </button>
          {pending ? (
            <button
              key='stop'
              className='send'
              type='button'
              aria-label='Stop generating'
              disabled={pending.saving}
              onClick={stop}
            >
              <Square fill='currentColor' />
            </button>
          ) : (
            <button
              key='send'
              className='send'
              type='submit'
              disabled={!draft.trim()}
              aria-label='Send message'
            >
              <ArrowUp />
            </button>
          )}
        </div>
      </form>
    </>
  );
}
