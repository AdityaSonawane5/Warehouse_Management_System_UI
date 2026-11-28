import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT) || 5173;
const apiBaseUrl =
  process.env.VITE_API_BASE_URL ||
  process.env.API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  'http://127.0.0.1:8000';

export default defineConfig({
  plugins: [react()],
  server: {
    host,
    port,
    strictPort: true,
  },
  preview: {
    host,
    port,
    strictPort: true,
  },
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl),
  },
});
