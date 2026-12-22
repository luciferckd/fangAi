export const modelId = 'HuggingFaceTB/SmolLM2-360M-Instruct';
export const revision = 'a10cc1512eabd3dde888204e902eca88bddb4951';

export async function isModelCached() {
  try {
    const url =
      'https://huggingface.co/' +
      modelId +
      '/resolve/' +
      revision +
      '/onnx/model_quantized.onnx';
    return Boolean(await caches.match(url));
  } catch {
    return false;
  }
}

// Keep complete turns together, reserving room for the new question and answer.
export function buildMessages(prompt, chats, countTokens) {
  const messages = [
    {
      role: 'system',
      content:
        'You are FangAI, a helpful assistant. Give clear, concise answers in English unless asked otherwise.',
    },
    { role: 'user', content: prompt },
  ];
  if (countTokens(messages) > 2048) {
    throw new Error(
      'This message is too long for local chat. Shorten it to about 2,000 tokens.',
    );
  }
  for (const chat of chats.slice(-6).reverse()) {
    const turn = [
      { role: 'user', content: chat.user_prompt },
      { role: 'assistant', content: chat.ai_response },
    ];
    const next = [messages[0], ...turn, ...messages.slice(1)];
    if (countTokens(next) > 2048) break;
    messages.splice(1, 0, ...turn);
  }
  return messages;
}
