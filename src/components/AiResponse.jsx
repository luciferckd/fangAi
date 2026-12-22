import { lazy, Suspense } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy } from 'lucide-react';
import { useSnackbar } from '../hooks/useSnackbar';
import fox from '../assets/fox.svg';

const Code = lazy(() => import('./Code'));

function CopyButton({ text, label }) {
  const { showSnackbar } = useSnackbar();
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      showSnackbar({ message: 'Copied to clipboard', timeOut: 1800 });
    } catch {
      showSnackbar({ message: 'Could not copy to the clipboard.' });
    }
  }
  return (
    <button
      className='icon'
      title={label}
      aria-label={label}
      onClick={copy}
    >
      <Copy />
    </button>
  );
}

function Block({ children }) {
  const text = String(children.props.children).trimEnd();
  const language = children.props.className?.replace('language-', '') || 'text';
  return (
    <div className='code-block'>
      <div>
        {language}
        <CopyButton
          text={text}
          label='Copy code'
        />
      </div>
      <Suspense fallback={<pre>{text}</pre>}>
        <Code
          language={language}
          text={text}
        />
      </Suspense>
    </div>
  );
}

const components = {
  pre: Block,
  // Model output must not cause requests to third-party image servers.
  img: ({ alt }) => <span>{alt}</span>,
  a: ({ href, children }) => (
    <a
      href={href}
      target='_blank'
      rel='noreferrer'
    >
      {children}
    </a>
  ),
};

export default function AiResponse({ text, streaming }) {
  return (
    <div className='response'>
      <img
        src={fox}
        alt='FangAI'
      />
      <div className='markdown'>
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={components}
        >
          {text}
        </Markdown>
        {!streaming && (
          <CopyButton
            text={text}
            label='Copy response'
          />
        )}
      </div>
    </div>
  );
}
