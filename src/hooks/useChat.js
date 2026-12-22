import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateLocally } from '../api/localAi';
import { generateWithGemini } from '../api/googleAi';
import { saveTurn } from '../lib/conversations';

export default function useChat({ user, conversation, onReady }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const controller = useRef(null);

  const stop = () => controller.current?.abort();
  useEffect(() => stop, []);

  async function send(provider) {
    const prompt = draft.trim();
    if (!prompt || controller.current) return;
    const local = provider === 'local';
    controller.current = new AbortController();
    const { signal } = controller.current;
    setError('');
    setPending({
      prompt,
      answer: '',
      status: local ? 'Loading local model' : 'Waiting for Gemini',
    });
    let answer;
    try {
      const generate = local ? generateLocally : generateWithGemini;
      answer = await generate({
        prompt,
        chats: conversation?.chats ?? [],
        signal,
        onUpdate({ chunk, status, progress, ready }) {
          if (ready) onReady();
          setPending((current) => ({
            ...current,
            status,
            progress,
            answer: current.answer + (chunk || ''),
          }));
        },
      });
      signal.throwIfAborted();
      if (!answer)
        throw new Error('No response received. Please try another prompt.');
      setPending({ prompt, answer, saving: true });
      const id = await saveTurn({
        conversationId: conversation?.$id,
        userId: user.$id,
        prompt,
        answer,
      });
      if (!signal.aborted) {
        await navigate('/' + id, {
          replace: Boolean(conversation),
          state: { provider },
        });
        setDraft('');
      }
    } catch (err) {
      if (!signal.aborted) {
        setError(
          answer
            ? 'Could not save the reply. Check your storage or connection and try again.'
            : err.message,
        );
      }
    } finally {
      controller.current = null;
      setPending(null);
    }
  }

  return { draft, setDraft, pending, error, send, stop };
}
