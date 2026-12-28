import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // three.js is one large chunk that only the landing page downloads
  build: { chunkSizeWarningLimit: 600 },
  server: {
    port: 5173,
    open: true
  }
});