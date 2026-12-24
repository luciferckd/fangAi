import { cwd } from 'node:process';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { handleBilling } from './server/billing.js';

// Run the same Vercel handler for development and local production previews.
// Credentials stay in the Node process and never enter Vite's client defines.
function billingApi(mode) {
  const env = loadEnv(mode, cwd(), [
    'VITE_APPWRITE_',
    'VITE_USE_LOCAL_MOCK',
    'APPWRITE_',
    'STRIPE_',
    'BILLING_',
  ]);
  function configure(server) {
    server.middlewares.use((req, res, next) => {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname !== '/api/billing') return next();
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
      });
      handleBilling(request, env)
        .then(async (result) => {
          res.writeHead(result.status, Object.fromEntries(result.headers));
          res.end(await result.text());
        })
        .catch(next);
    });
  }
  return {
    name: 'fangai-billing',
    configureServer: configure,
    configurePreviewServer: configure,
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), billingApi(mode)],
  optimizeDeps: {
    include: ['@huggingface/transformers'],
  },
  server: { port: 3000 },
  css: { postcss: './postcss.config.js' },
}));
