let worker;
let loaded = false;

export function isModelLoaded() {
  return loaded;
}

export function generateLocally({ prompt, chats, signal, onUpdate }) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    worker ??= new Worker(
      new URL('../lib/inference.worker.js', import.meta.url),
      {
        type: 'module',
      },
    );
    const cleanup = () => {
      signal.removeEventListener('abort', cancel);
      worker.onmessage = worker.onerror = null;
    };
    const stop = (error) => {
      cleanup();
      worker.terminate();
      worker = null;
      loaded = false;
      reject(error);
    };
    const cancel = () => stop(signal.reason);
    signal.addEventListener('abort', cancel, { once: true });
    worker.onerror = () =>
      stop(
        new Error(
          'Could not start local AI. Reload in a browser with WebAssembly support.',
        ),
      );
    worker.onmessage = ({ data }) => {
      if (data.error) return stop(new Error(data.error));
      if (data.ready) loaded = true;
      if ('answer' in data) {
        cleanup();
        resolve(data.answer);
      } else {
        onUpdate(data);
      }
    };
    worker.postMessage({
      prompt,
      chats: chats
        .slice(-6)
        .map(({ user_prompt, ai_response }) => ({ user_prompt, ai_response })),
    });
  });
}
