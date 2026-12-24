export function serializeChat({ title, messages }, format) {
  if (format === 'json') return JSON.stringify({ title, messages }, null, 2);
  return [
    '# ' + title,
    ...messages.flatMap(({ question, answer }) => [
      '## You\n\n' + question,
      '## FangAI\n\n' + answer,
    ]),
  ].join('\n\n');
}

export function downloadChat(chat, format) {
  const name =
    chat.title
      .replace(/[^\p{L}\p{N}_ -]/gu, '')
      .trim()
      .slice(0, 72) || 'Chat';
  const type = format === 'json' ? 'application/json' : 'text/markdown';
  const blob = new Blob([serializeChat(chat, format)], {
    type: type + ';charset=utf-8',
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'FangAI - ' + name + '.' + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
