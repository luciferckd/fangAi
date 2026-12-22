import { useState, useLayoutEffect, useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export default function UserPrompt({ text }) {
  const content = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflow, setOverflow] = useState(false);

  useLayoutEffect(() => {
    const element = content.current;
    if (expanded) return;
    const observer = new ResizeObserver(() =>
      setOverflow(element.scrollHeight > element.clientHeight),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [expanded]);

  return (
    <div className='user-message'>
      <div
        ref={content}
        className={expanded ? '' : 'clamp'}
      >
        {text}
      </div>
      {overflow && (
        <button
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? (
            <>
              <ChevronUp />
              Show less
            </>
          ) : (
            <>
              <ChevronDown />
              Show more
            </>
          )}
        </button>
      )}
    </div>
  );
}
