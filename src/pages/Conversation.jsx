import { useLayoutEffect, useRef } from 'react';
import { LoaderCircle } from 'lucide-react';
import AiResponse from '../components/AiResponse';
import UserPrompt from '../components/UserPrompt';

export default function Conversation({ chats = [], pending }) {
  const scroller = useRef(null);
  const follow = useRef(true);
  const prompt = pending?.prompt;
  useLayoutEffect(() => {
    follow.current = true;
  }, [prompt, chats.length]);

  useLayoutEffect(() => {
    const element = scroller.current;
    if (follow.current) element.scrollTop = element.scrollHeight;
  }, [pending, chats]);

  return (
    <section
      className='transcript'
      aria-label='Conversation'
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget;
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
    >
      <div className='messages'>
        {chats.map(({ $id, user_prompt, ai_response }) => (
          <article key={$id}>
            <UserPrompt text={user_prompt} />
            <AiResponse text={ai_response} />
          </article>
        ))}
        {pending && (
          <article>
            <UserPrompt text={pending.prompt} />
            {pending.answer ? (
              <AiResponse
                text={pending.answer}
                streaming
              />
            ) : (
              <div
                className='progress'
                role='status'
              >
                <LoaderCircle />
                {pending.status}
                {pending.progress != null && (
                  <>
                    <progress
                      max={100}
                      value={pending.progress}
                    />
                    {pending.progress}%
                  </>
                )}
              </div>
            )}
          </article>
        )}
      </div>
    </section>
  );
}
