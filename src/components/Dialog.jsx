import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, children, close, className }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    element.querySelector('[data-focus]')?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={className}
      onCancel={close}
      aria-labelledby='dialog-title'
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <div className='dialog-body'>
        <div className='dialog-title'>
          <h2 id='dialog-title'>{title}</h2>
          <button
            type='button'
            className='icon'
            aria-label='Close'
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
