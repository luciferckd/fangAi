export function getApiKey() {
  const key =
    localStorage.getItem('gemini_api_key')?.trim() ||
    import.meta.env.VITE_GEMINI_API_KEY?.trim();
  return key === 'your_gemini_api_key_here' ? '' : key || '';
}

export async function generateWithGemini({ prompt, chats, signal, onUpdate }) {
  const key = getApiKey();
  if (!key)
    throw new Error(
      'Add your Gemini API key in Settings or switch to SmolLM2.',
    );
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const model = new GoogleGenerativeAI(key).getGenerativeModel({
    model: import.meta.env.VITE_GEMINI_MODEL || 'gemini-3.5-flash-lite',
  });
  const history = chats.flatMap(({ user_prompt, ai_response }) => [
    { role: 'user', parts: [{ text: user_prompt }] },
    { role: 'model', parts: [{ text: ai_response }] },
  ]);
  try {
    const { stream, response } = await model
      .startChat({ history })
      .sendMessageStream(prompt, { signal });
    // Handle the aggregate promise even if reading the stream fails.
    response.catch(() => {});
    for await (const part of stream) onUpdate({ chunk: part.text() });
    return (await response).text().trim();
  } catch (error) {
    signal.throwIfAborted();
    throw new Error(
      error.status === 429
        ? 'Gemini quota exceeded. Try again later or switch to SmolLM2.'
        : 'Gemini could not respond. Check your API key and connection or switch to SmolLM2.',
    );
  }
}
