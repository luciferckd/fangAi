import { env, pipeline, TextStreamer } from '@huggingface/transformers';
import wasm from '../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url';
import { buildMessages, modelId, revision } from './localModel.js';

// Serve the runtime from the app. Only the model files come from the Hub.
env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = {
  wasm: new URL(wasm, self.location.href).href,
};
env.backends.onnx.wasm.numThreads = 1;

let generator;
let lastPercent;

function reportDownload({ status, file, loaded }) {
  if (!file?.endsWith('.onnx')) return;
  if (status === 'progress') {
    // The pinned q8 file has a known size even when Content-Length is absent.
    const percent = Math.round((loaded / 364564671) * 100);
    if (percent !== lastPercent) {
      lastPercent = percent;
      self.postMessage({ status: 'Loading local model', progress: percent });
    }
  }
  if (status === 'done') self.postMessage({ status: 'Starting local model' });
}

self.onmessage = async ({ data: { prompt, chats } }) => {
  try {
    const firstLoad = !generator;
    generator ??= await pipeline('text-generation', modelId, {
      revision,
      dtype: 'q8',
      device: 'wasm',
      progress_callback: reportDownload,
    });
    self.postMessage({ status: 'Thinking', ready: firstLoad });
    const { tokenizer } = generator;
    const messages = buildMessages(
      prompt,
      chats,
      (turns) =>
        tokenizer.apply_chat_template(turns, {
          add_generation_prompt: true,
          return_tensor: false,
        }).length,
    );
    const streamer = new TextStreamer(tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (chunk) => self.postMessage({ chunk }),
    });
    const [result] = await generator(messages, {
      do_sample: false,
      max_new_tokens: 320,
      repetition_penalty: 1.1,
      streamer,
    });
    self.postMessage({ answer: result.generated_text.at(-1).content.trim() });
  } catch (error) {
    console.error('[FangAI] Local model', error);
    self.postMessage({
      error: error.message.startsWith('This message is too long')
        ? error.message
        : generator
          ? 'Local generation failed. Try a shorter prompt or reload this page.'
          : 'Could not load SmolLM2. Check your connection to Hugging Face and available browser storage, then try again.',
    });
  }
};
