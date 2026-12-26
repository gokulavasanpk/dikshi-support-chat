
import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/customer-support/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        chat: resolve(__dirname, 'chat.html'),
        admin: resolve(__dirname, 'admin.html'),
        developer: resolve(__dirname, 'developer.html'),
        hardware: resolve(__dirname, 'hardware.html'),
        history: resolve(__dirname, 'history.html'),
      },
    },
  },
});
