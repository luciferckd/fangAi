import { useState } from 'react';
import { Link, useLoaderData, useNavigate } from 'react-router-dom';
import {
  Check,
  Cpu,
  CreditCard,
  LogOut,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import { account, localStorageMode } from '../lib/appwrite';
import { usePreferences } from '../hooks/usePreferences';
import Billing from './Billing';
import Dialog from './Dialog';
import GeminiKey from './GeminiKey';
import ModelOptions from './ModelOptions';
import './Settings.css';

const sections = [
  { id: 'settings', label: 'General', icon: SlidersHorizontal },
  { id: 'models', label: 'AI models', icon: Cpu },
  { id: 'billing', label: 'Plans & billing', icon: CreditCard },
];

function Profile() {
  const { user } = useLoaderData();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setSigningOut(true);
    setError(false);
    try {
      await account.deleteSession('current');
      navigate('/login');
    } catch {
      setError(true);
      setSigningOut(false);
    }
  }

  return (
    <section className='profile-summary'>
      <span className='avatar'>
        {user.guest ? <UserRound /> : user.name.slice(0, 1).toUpperCase()}
      </span>
      <div>
        <strong>{user.name}</strong>
        {user.email && <small title={user.email}>{user.email}</small>}
        <small>
          {localStorageMode
            ? 'Chats saved in this browser'
            : 'Chats saved to Appwrite'}
        </small>
        {error && (
          <small role='alert'>Could not sign out. Please try again.</small>
        )}
      </div>
      {user.guest ? (
        <Link to='/login'>Sign in</Link>
      ) : (
        <button
          disabled={signingOut}
          onClick={signOut}
        >
          <LogOut />
          Sign out
        </button>
      )}
    </section>
  );
}

function Scene() {
  return (
    <svg
      viewBox='0 0 140 74'
      preserveAspectRatio='xMidYMid slice'
    >
      <circle
        cx='99'
        cy='30'
        r='12'
        fill='var(--sample-sun)'
      />
      <path
        d='M0 30 20 39 28 36 49 46 64 41 75 44 92 36 104 42 130 24 140 27V74H0Z'
        fill='var(--sample-far)'
      />
      <path
        d='M0 39 18 46 29 43 62 56 39 60H0ZM140 36 116 50 100 48 73 57 140 61Z'
        fill='var(--sample-mid)'
      />
      <path
        d='M0 46 15 52 39 64 54 65 0 70ZM140 41 121 54 101 62 82 64 140 69Z'
        fill='var(--sample-near)'
      />
      <path
        d='M0 55 4 56 9 37 14 59 17 60 21 46 26 64 45 74H0ZM140 51 134 55 130 39 125 60 121 50 117 64 95 74H140Z'
        fill='var(--sample-front)'
      />
    </svg>
  );
}

function ThemePreview({ mode }) {
  return (
    <span
      aria-hidden='true'
      className={'theme-preview ' + mode}
    >
      <Scene />
      {mode === 'system' && (
        <span className='theme-half dark'>
          <Scene />
        </span>
      )}
    </span>
  );
}

function Switch({ label, description, checked, onChange }) {
  return (
    <button
      className='preference-row'
      role='switch'
      aria-label={label}
      aria-checked={checked}
      onClick={onChange}
    >
      <span>
        {label}
        <small>{description}</small>
      </span>
      <span className='switch-track' />
    </button>
  );
}

function GeneralSettings() {
  const {
    theme,
    setTheme,
    enterToSend,
    toggleEnter,
    showShortcuts,
    toggleShortcuts,
  } = usePreferences();
  const modifier = navigator.platform.includes('Mac') ? '⌘' : 'Ctrl';
  return (
    <>
      <Profile />
      <section>
        <h3>Appearance</h3>
        <div
          className='theme-choices'
          role='group'
          aria-label='Appearance'
        >
          {['light', 'dark', 'system'].map((mode) => (
            <button
              key={mode}
              aria-pressed={mode === theme}
              onClick={() => setTheme(mode)}
            >
              <ThemePreview mode={mode} />
              {mode === theme && (
                <span className='theme-check'>
                  <Check />
                </span>
              )}
              {mode[0].toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>Chat preferences</h3>
        <Switch
          label='Send with Enter'
          checked={enterToSend}
          onChange={toggleEnter}
          description={
            enterToSend
              ? 'Use Shift + Enter for a new line.'
              : `Use ${modifier} + Enter to send.`
          }
        />
        <Switch
          label='Prompt shortcuts'
          checked={showShortcuts}
          onChange={toggleShortcuts}
          description='Show prompt ideas in new chats.'
        />
      </section>
    </>
  );
}

export default function Settings({
  section,
  setSection,
  close,
  provider,
  setProvider,
  busy,
  billingResult,
}) {
  const [keyDraft, setKeyDraft] = useState('');
  const [billingInterval, setBillingInterval] = useState('month');

  function moveTab(event, index) {
    const next = {
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      Home: 0,
      End: sections.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + sections.length) % sections.length;
    event.currentTarget.parentElement.children[target].focus();
    setSection(sections[target].id);
  }

  return (
    <Dialog
      title='Settings'
      className='settings-dialog'
      close={close}
    >
      <div className='settings-layout'>
        <div
          className='settings-tabs'
          role='tablist'
          aria-label='Settings'
        >
          {sections.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={'tab-' + item.id}
                role='tab'
                aria-controls='settings-panel'
                aria-selected={section === item.id}
                tabIndex={section === item.id ? 0 : -1}
                onKeyDown={(event) => moveTab(event, index)}
                onClick={() => setSection(item.id)}
              >
                <Icon />
                {item.label}
              </button>
            );
          })}
        </div>
        <div
          key={section}
          role='tabpanel'
          id='settings-panel'
          aria-labelledby={'tab-' + section}
          tabIndex={0}
        >
          {section === 'settings' && <GeneralSettings />}
          {section === 'models' && (
            <>
              <section>
                <h3>Model for this chat</h3>
                <div className='model-choices'>
                  <ModelOptions
                    provider={provider}
                    busy={busy}
                    onSelect={setProvider}
                  />
                </div>
              </section>
              <GeminiKey
                draft={keyDraft}
                setDraft={setKeyDraft}
              />
            </>
          )}
          {section === 'billing' && (
            <Billing
              result={billingResult}
              interval={billingInterval}
              onIntervalChange={setBillingInterval}
            />
          )}
        </div>
      </div>
    </Dialog>
  );
}
