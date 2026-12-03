import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El proxy /api/planify (que agrega X-API-Key desde PLANIFY_API_KEY) se agrega en PLN-T-063 (spec-pack/07 §3.0).
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
