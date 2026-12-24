import { useState } from 'react';
import {
  NavLink,
  useLoaderData,
  useNavigate,
  useRevalidator,
} from 'react-router-dom';
import {
  BookOpen,
  ChevronRight,
  MessageSquare,
  MessagesSquare,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useSnackbar } from '../hooks/useSnackbar';
import { deleteConversation } from '../lib/conversations';
import Dialog from './Dialog';
import fox from '../assets/fox.svg';

export default function Sidebar({
  closeDrawer,
  collapse,
  newChat,
  dialog,
  setDialog,
  showLibrary,
  busy,
}) {
  const { user, conversations, conversation } = useLoaderData();
  const navigate = useNavigate();
  const { revalidate } = useRevalidator();
  const { showSnackbar } = useSnackbar();
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const matches = conversations.filter(({ title }) =>
    title.toLowerCase().includes(search.trim().toLowerCase()),
  );

  function open(name) {
    closeDrawer();
    setDialog(name);
  }

  async function remove() {
    setDeleting(true);
    try {
      await deleteConversation(selected.$id);
      if (selected.$id === conversation?.$id) {
        await navigate('/', { replace: true });
      } else {
        await revalidate();
      }
      showSnackbar({ message: 'Chat deleted' });
      open('');
    } catch {
      showSnackbar({ message: 'Could not delete this chat.' });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <button
        className='backdrop'
        aria-label='Close navigation'
        onClick={closeDrawer}
      />
      <aside>
        <div className='brand-row'>
          <div className='brand'>
            <img
              src={fox}
              alt=''
            />
            FangAI
          </div>
          <button
            className='icon desktop'
            onClick={collapse}
            aria-label='Collapse sidebar'
          >
            <PanelLeft />
          </button>
          <button
            className='icon mobile'
            onClick={closeDrawer}
            aria-label='Close sidebar'
          >
            <X />
          </button>
        </div>
        <button
          className='primary new-chat'
          onClick={() => {
            closeDrawer();
            newChat();
          }}
        >
          <Plus />
          New chat
        </button>
        <button
          className='side-item'
          onClick={() => {
            setSearch('');
            open('search');
          }}
        >
          <Search /> Search chats{' '}
          <kbd>{navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K'}</kbd>
        </button>
        <button
          className='side-item'
          disabled={busy}
          onClick={() => showLibrary()}
        >
          <BookOpen />
          Prompt library
        </button>
        <h2>Recent chats</h2>
        <nav aria-label='Recent chats'>
          {conversations.map((item) => (
            <div
              className='history-item'
              key={item.$id}
            >
              <NavLink
                to={'/' + item.$id}
                title={item.title}
                onClick={closeDrawer}
              >
                <MessageSquare />
                <span>{item.title}</span>
              </NavLink>
              <button
                className='icon'
                aria-label={'Delete ' + item.title}
                disabled={busy}
                onClick={() => {
                  setSelected(item);
                  open('delete');
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
          {!conversations.length && (
            <div className='empty'>
              <MessagesSquare />
              Your chats will appear here
            </div>
          )}
        </nav>
        <button
          className='side-item plan-link'
          onClick={() => open('billing')}
        >
          <Sparkles />
          Plans &amp; billing
        </button>
        <button
          className='side-item'
          onClick={() => open('settings')}
        >
          <Settings />
          Settings
        </button>
        <div className='account-row'>
          <button
            className='profile'
            onClick={() => (user.guest ? navigate('/login') : open('settings'))}
          >
            <span className='avatar'>
              {user.guest ? <UserRound /> : user.name.slice(0, 1).toUpperCase()}
            </span>
            <span>
              {user.name}
              <small>{user.guest ? 'Sign in' : user.email}</small>
            </span>
            <ChevronRight />
          </button>
        </div>
      </aside>
      {dialog === 'search' && (
        <Dialog
          title='Search chats'
          close={() => open('')}
        >
          <label className='search'>
            <Search />
            <input
              data-focus
              aria-label='Search by title'
              placeholder='Search by title'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className='results'>
            {matches.map(({ $id, title }) => (
              <button
                key={$id}
                onClick={() => {
                  open('');
                  navigate('/' + $id);
                }}
              >
                <MessageSquare />
                {title}
              </button>
            ))}
            {!matches.length && (
              <p>
                {conversations.length
                  ? 'No matching chats.'
                  : 'Start a chat to see it here.'}
              </p>
            )}
          </div>
        </Dialog>
      )}
      {dialog === 'delete' && (
        <Dialog
          title='Delete chat?'
          close={() => open('')}
        >
          <p>
            “{selected.title}” and its messages will be permanently deleted.
          </p>
          <div className='actions'>
            <button onClick={() => open('')}>Cancel</button>
            <button
              className='primary danger'
              disabled={deleting}
              onClick={remove}
            >
              Delete chat
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
