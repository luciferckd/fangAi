import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../hooks/usePreferences';
import ModelOptions from './ModelOptions';
import {
  ChevronDown,
  Cloud,
  Cpu,
  Download,
  Menu,
  Moon,
  PanelLeft,
  Sun,
} from 'lucide-react';

export default function TopAppBar({
  openDrawer,
  exportChat,
  expand,
  provider,
  setProvider,
  busy,
}) {
  const { dark, setTheme } = usePreferences();
  const local = provider === 'local';
  const [open, setOpen] = useState(false);
  const picker = useRef(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!picker.current?.contains(event.target) || event.key === 'Escape')
        setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, [open]);

  return (
    <header>
      <button
        className='icon mobile'
        aria-label='Open sidebar'
        onClick={openDrawer}
      >
        <Menu />
      </button>
      <button
        className='icon expand'
        aria-label='Expand sidebar'
        onClick={expand}
      >
        <PanelLeft />
      </button>
      <div
        className='picker'
        ref={picker}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <button
          className='picker-toggle'
          disabled={busy}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {local ? (
            <>
              <Cpu />
              SmolLM2 <span>360M</span>
            </>
          ) : (
            <>
              <Cloud />
              Gemini
            </>
          )}
          <ChevronDown />
        </button>
        {open && (
          <div className='model-options'>
            <ModelOptions
              provider={provider}
              busy={busy}
              onSelect={(next) => {
                setProvider(next);
                setOpen(false);
              }}
            />
          </div>
        )}
      </div>
      <span className={'mode' + (local ? '' : ' cloud')}>
        {local ? 'Local mode' : 'Cloud mode'}
      </span>
      {exportChat && (
        <button
          className='icon export-chat'
          onClick={exportChat}
          title='Export chat'
          aria-label='Export chat'
        >
          <Download />
        </button>
      )}
      <button
        className='icon theme'
        onClick={() => setTheme(dark ? 'light' : 'dark')}
        aria-label={'Switch to ' + (dark ? 'light' : 'dark') + ' mode'}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
    </header>
  );
}
