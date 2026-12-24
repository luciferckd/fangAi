# FangAI

FangAI is a React and Vite chat app. Start it with Node 22.14 or newer.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. The default workspace supports guest chat without an API key. Press Ctrl+K or ⌘K to search chat titles. The paperclip inserts the contents of a small text file into the editable draft.

Open **Settings → General** to choose Light, Dark or System, hide prompt shortcuts or change how Enter works. These preferences are saved in this browser. By default Enter sends and Shift+Enter inserts a newline. Turn off **Send with Enter** to use Enter for new lines and Ctrl+Enter or ⌘+Enter to send.

## Local AI

The first local send asks before downloading about 365 MB of [SmolLM2 360M Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) model files from Hugging Face. [Transformers.js](https://huggingface.co/docs/transformers.js/en/pipelines) runs the quantized model in a Web Worker using WebAssembly. The app serves the runtime and fonts. Model weights are fetched on demand and stay out of source control.

Use localhost or HTTPS for browser storage. Once the model is cached, generation can run without contacting the Hub. The app itself still needs to be served. Private windows, storage limits and cleared site data may require another download. Stop cancels generation and keeps the draft. Local chat uses up to six previous turns within a 2,048-token input budget and generates up to 320 tokens. This small model works best with short, straightforward requests.

The prompt library and **Surprise me** use 24 edited examples from [fka/prompts.chat on Hugging Face](https://huggingface.co/datasets/fka/prompts.chat/tree/bac07e1fb14ece2b309260a7cafbd22ec32b1921) (CC0-1.0). Each `act` in `src/data/prompts.json` identifies a source role. Prompts were shortened, grouped and given concrete examples for the smaller model. They populate editable drafts and are separate from the model weights.

## Storage and optional services

- Guest and local profile chats use this browser's local storage. Profiles organize history on a shared origin and do not provide secure account isolation. Existing local profiles and conversations use the previous storage keys. Signing into an older profile upgrades its password record. Create a local profile before signing in with a new email.
- For remote accounts set `VITE_USE_LOCAL_MOCK=false`, supply a real Appwrite project ID and database ID, and configure the existing `conversation` and `chats` collections with per-user permissions. The placeholder `fang-ai` selects browser storage. Appwrite stores chats even when inference runs locally. A cloud outage does not silently switch profile storage.
- To use Google Gemini, open **Settings → AI models**, save a key and select Gemini for this chat. New chats start with SmolLM2. Each send to Gemini includes the current chat history. The optional `VITE_GEMINI_MODEL` overrides the default model. A key saved in Settings is shared by profiles in this browser. Remove it before leaving a shared device. Vite embeds `VITE_*` values in client code, so leave `VITE_GEMINI_API_KEY` empty in public builds. Use a backend for shared service credentials.

## Stripe subscriptions

Open **Plans & billing** from the sidebar or Settings. Free keeps all existing features. Pro adds Markdown and JSON exports of saved chats. In local mode the plan picker uses illustrative prices and a sample chat. It cannot start a payment. The configured workspace gets prices from Stripe.

### Set up a test workspace

1. Use an Appwrite Cloud project with the existing chat collections. In `.env.local`, set `VITE_USE_LOCAL_MOCK=false` and provide the project ID, database ID and regional endpoint ending in `/v1`. Register the app's hostname as a web platform. The browser creates an [Appwrite JWT](https://appwrite.io/docs/products/auth/jwt) for billing requests. Use the same project and endpoint on the server.
2. In that database, create a private collection with ID `billing_customers`. Add a required string attribute `customerId` of length 255. Grant no client permissions. Set `APPWRITE_API_KEY` to a server [API key](https://appwrite.io/docs/advanced/security/api-keys) scoped to reading and writing documents in the legacy database. The server uses this key only to link each account to its Stripe customer. Keep the collection when deploying updates. Chat exports use the requesting user's permissions.
3. In a Stripe sandbox, create a Pro product with a fixed recurring monthly price and optionally a yearly price. Set `STRIPE_SECRET_KEY` to the test secret and copy the price IDs into `STRIPE_PRO_MONTHLY_PRICE_ID` and `STRIPE_PRO_YEARLY_PRICE_ID`. Use standard per-unit prices, billed every month or every year. When replacing a price, keep previously sold IDs in `STRIPE_PRO_PREVIOUS_PRICE_IDS` as a comma-separated list to retain access for existing subscribers.
4. Configure the [Stripe customer portal](https://docs.stripe.com/customer-management) to allow payment method updates and subscription cancellation. Restrict any plan switching to the configured Pro prices. Use Stripe's standard Checkout and portal domains.
5. Set `BILLING_ORIGIN` to the exact frontend origin, including the port for local development. Restart Vite and sign in. Use [Stripe test payment methods](https://docs.stripe.com/testing) to exercise Checkout, then open a saved chat and select **Export chat**. Use **Manage billing** to test cancellation and check the access end date.

### Deployment and access

Vite dev and preview run the same billing handler as the Vercel function at `/api/billing`. Deploy the `my-web` directory, including `api` and `server`, with a Node 22 or newer runtime. Static hosting of `dist` alone only supports the preview. Set the environment variables in the hosting project and redeploy. Never prefix the Stripe secret or Appwrite service key with `VITE_`.

Live billing requires an HTTPS `BILLING_ORIGIN`, live Stripe credentials, live prices, a configured live portal and explicit `STRIPE_LIVE_ENABLED=true`. The default is disabled. Test and live customer links are separate.

The server reads [Stripe subscription status](https://docs.stripe.com/billing/subscriptions/overview) on billing views, checkout requests and each export. Access requires an active or trialing automatically collected subscription at an allowed price, with collection unpaused. Scheduled cancellation retains access until the subscription ends. The return URL only opens the dialog. This integration stores no local subscription status and needs no webhook for access checks. Configure Stripe email notifications separately if needed.

## Checks

```sh
npm test
npm run lint
npm run build
npm run preview
```

The Node tests cover context limits, prompt data, local profile isolation, chat deletion and billing. Billing tests use the real Stripe SDK with simulated HTTP responses. They run without credentials or charges. For a browser smoke test, send a short local prompt, wait for the reply, reload and send a follow-up with external requests blocked. Check the conversation history after another reload.
