import { useEffect, useRef, useState } from 'react';
import {
  useLoaderData,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom';
import { Download } from 'lucide-react';
import { isModelCached } from './lib/localModel';
import { isModelLoaded } from './api/localAi';
import { useSnackbar } from './hooks/useSnackbar';
import { usePreferences } from './hooks/usePreferences';
import { localStorageMode } from './lib/appwrite';
import { getApiKey } from './api/googleAi';
import useChat from './hooks/useChat';
import Sidebar from './components/sidebar';
import TopAppBar from './components/topAppBar';
import PromptField from './components/promptField';
import PromptLibrary, { Suggestions } from './components/PromptLibrary';
import Dialog from './components/Dialog';
import Settings from './components/Settings';
import Landscape from './components/Landscape';
import Conversation from './pages/Conversation';
import fox from './assets/fox.svg';

export default function App() {
  const { conversation, user } = useLoaderData();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <Workspace
      key={user.$id + (conversation?.$id ?? location.key)}
      collapsed={collapsed}
      setCollapsed={setCollapsed}
    />
  );
}

function Workspace({ collapsed, setCollapsed }) {
  const { user, conversation } = useLoaderData();
  const location = useLocation();
  const navigationType = useNavigationType();
  // Only carry a cloud selection through the redirect after sending a message.
  const [provider, setProvider] = useState(
    navigationType === 'POP' ? 'local' : (location.state?.provider ?? 'local'),
  );
  const navigate = useNavigate();
  const input = useRef(null);
  const [drawer, setDrawer] = useState(false);
  const outcome = new URLSearchParams(location.search).get('billing');
  const returned = ['success', 'cancel', 'portal'].includes(outcome);
  const [dialog, setDialog] = useState(returned ? 'billing' : '');
  const [category, setCategory] = useState('');
  const { showSnackbar } = useSnackbar();
  const { showShortcuts } = usePreferences();
  const chat = useChat({
    user,
    conversation,
    onReady: async () => {
      if (!(await isModelCached())) {
        showSnackbar({
          message:
            'SmolLM2 is available in this tab only. Your browser could not cache the model.',
          timeOut: 7500,
        });
      }
    },
  });
  const home = !conversation && !chat.pending;
  const local = provider === 'local';
  const close = () => setDialog('');
  const showBilling = () => setDialog('billing');

  function showLibrary(name = '') {
    if (chat.pending) return;
    setCategory(name);
    setDrawer(false);
    setDialog('library');
  }

  function insert(text) {
    close();
    chat.setDraft((draft) => (draft ? draft + '\n\n' + text : text));
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(
        input.current.value.length,
        input.current.value.length,
      );
    });
  }

  async function submit() {
    if (local && !isModelLoaded() && !(await isModelCached()))
      return setDialog('download');
    if (!input.current) return;
    if (!local && !getApiKey()) return setDialog('models');
    chat.send(provider);
  }

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    const closeDrawer = () => setDrawer(false);
    desktop.addEventListener('change', closeDrawer);
    const shortcuts = (event) => {
      if (document.querySelector('dialog[open]')) return;
      if (event.key === 'Escape') setDrawer(false);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setDrawer(false);
        setDialog('search');
      }
    };
    window.addEventListener('keydown', shortcuts);
    return () => {
      window.removeEventListener('keydown', shortcuts);
      desktop.removeEventListener('change', closeDrawer);
    };
  }, []);

  return (
    <div
      className={
        'workspace' +
        (collapsed ? ' collapsed' : '') +
        (drawer ? ' drawer-open' : '')
      }
    >
      <title>
        {conversation ? conversation.title + ' · FangAI' : 'FangAI'}
      </title>
      <Sidebar
        closeDrawer={() => setDrawer(false)}
        collapse={() => setCollapsed(true)}
        newChat={() => navigate('/')}
        dialog={dialog}
        setDialog={setDialog}
        showLibrary={showLibrary}
        busy={Boolean(chat.pending)}
      />
      <main
        className={home ? 'home' : 'thread'}
        inert={drawer}
      >
        {home && <Landscape />}
        <TopAppBar
          openDrawer={() => setDrawer(true)}
          exportChat={conversation ? showBilling : null}
          expand={() => setCollapsed(false)}
          provider={provider}
          setProvider={setProvider}
          busy={Boolean(chat.pending)}
        />
        {home ? null : (
          <Conversation
            chats={conversation?.chats}
            pending={chat.pending}
          />
        )}
        <div className='composer-area'>
          {home && (
            <div className='greeting'>
              <img
                src={fox}
                alt=''
              />
              <h1>How can I help today?</h1>
            </div>
          )}
          <PromptField
            chat={chat}
            input={input}
            submit={submit}
            insert={insert}
          />
          {home && showShortcuts && <Suggestions onSelect={showLibrary} />}
        </div>
        <footer>FangAI can make mistakes. Check important information.</footer>
      </main>

      {dialog === 'library' && (
        <PromptLibrary
          initialCategory={category}
          choose={insert}
          close={close}
        />
      )}
      {['settings', 'models', 'billing'].includes(dialog) && (
        <Settings
          section={dialog}
          setSection={setDialog}
          provider={provider}
          setProvider={setProvider}
          busy={Boolean(chat.pending)}
          billingResult={outcome}
          close={() => {
            close();
            if (returned) navigate(location.pathname, { replace: true });
          }}
        />
      )}
      {dialog === 'download' && (
        <Dialog
          title='Run SmolLM2 on this device'
          close={close}
        >
          <p>
            FangAI will download about <strong>365 MB</strong> of model files
            from Hugging Face. Your browser can cache them for future chats.
          </p>
          <p>
            Replies are generated on this device.{' '}
            {localStorageMode
              ? 'Chats are saved in this browser.'
              : 'Your chats are stored in your Appwrite account.'}
          </p>
          <div className='actions'>
            <button onClick={close}>Cancel</button>
            <button
              className='primary'
              onClick={() => {
                close();
                chat.send('local');
              }}
            >
              <Download />
              Download and send
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
