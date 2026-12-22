import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Cloud,
  Cpu,
  Menu,
  Moon,
  PanelLeft,
  Sun,
} from 'lucide-react';

export default function TopAppBar({
  openDrawer,
  expand,
  local,
  setProvider,
  busy,
}) {
  const [dark, setDark] = useState(
    document.documentElement.dataset.theme === 'dark',
  );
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

  function toggleTheme() {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('fang_theme', theme);
    setDark(!dark);
  }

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
            <button
              onClick={() => {
                setProvider('local');
                setOpen(false);
              }}
            >
              <Cpu />
              <span>
                SmolLM2 360M
                <small>
                  Runs in your browser. First download is about 365 MB.
                </small>
              </span>
              {local && <Check />}
            </button>
            <button
              onClick={() => {
                setProvider('gemini');
                setOpen(false);
              }}
            >
              <Cloud />
              <span>
                Gemini
                <small>
                  Uses your API key. Sending a message shares this chat with
                  Google.
                </small>
              </span>
              {!local && <Check />}
            </button>
          </div>
        )}
      </div>
      <span className={'mode' + (local ? '' : ' cloud')}>
        {local ? 'Local mode' : 'Cloud mode'}
      </span>
      <button
        className='icon theme'
        onClick={toggleTheme}
        aria-label={'Switch to ' + (dark ? 'light' : 'dark') + ' mode'}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
    </header>
  );
}
