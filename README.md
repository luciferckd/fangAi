# FangAI

FangAI is a React and Vite chat app. Start it with Node 22.14 or newer.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. The default workspace supports guest chat without an API key. Press Ctrl+K or ⌘K to search chat titles. Enter sends and Shift+Enter inserts a newline. The paperclip inserts the contents of a small text file into the editable draft.

## Local AI

The first local send asks before downloading about 365 MB of [SmolLM2 360M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) model files from Hugging Face. [Transformers.js](https://huggingface.co/docs/transformers.js/en/pipelines) runs the quantized model in a Web Worker using WebAssembly. The app serves the runtime and fonts. Model weights are fetched on demand and stay out of source control.

Use localhost or HTTPS for browser storage. Once the model is cached, generation can run without contacting the Hub. The app itself still needs to be served. Private windows, storage limits and cleared site data may require another download. Stop cancels generation and keeps the draft. Local chat uses up to six previous turns within a 2,048-token input budget and generates up to 320 tokens. This small model works best with short, straightforward requests.

The prompt library and **Surprise me** use 24 edited examples from [fka/prompts.chat on Hugging Face](https://huggingface.co/datasets/fka/prompts.chat/tree/bac07e1fb14ece2b309260a7cafbd22ec32b1921) (CC0-1.0). Each `act` in `src/data/prompts.json` identifies a source role. Prompts were shortened, grouped and given concrete examples for the smaller model. They populate editable drafts and are separate from the model weights.

## Storage and optional services

- Guest and local profile chats use this browser's local storage. Profiles organize history on a shared origin and do not provide secure account isolation. Existing local profiles and conversations use the previous storage keys. Signing into an older profile upgrades its password record. Create a local profile before signing in with a new email.
- For remote accounts set `VITE_USE_LOCAL_MOCK=false`, supply a real Appwrite project ID and database ID, and configure the existing `conversation` and `chats` collections with per-user permissions. The placeholder `fang-ai` selects browser storage. Appwrite stores chats even when inference runs locally. A cloud outage does not silently switch profile storage.
- To use Google Gemini, set a key in Settings and select Gemini in the model picker. Each send includes the current chat history. The optional `VITE_GEMINI_MODEL` overrides the default model. A key saved in Settings is shared by profiles in this browser. Clear it before leaving a shared device. Vite embeds `VITE_*` values in client code, so leave `VITE_GEMINI_API_KEY` empty in public builds. Use a backend for shared service credentials.

## Checks

```sh
npm test
npm run lint
npm run build
npm run preview
```

The Node tests cover context limits, prompt data, local profile isolation and chat deletion. For a browser smoke test, send a short local prompt, wait for the reply, reload and send a follow-up with external requests blocked. Check the conversation history after another reload.
