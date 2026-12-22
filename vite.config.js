import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['@huggingface/transformers'],
  },
  server: {
    port: 3000,
  },
  css: {
    postcss: './postcss.config.js',
  },
});
