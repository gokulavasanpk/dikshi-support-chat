import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: '../backend/wwwroot',
    emptyOutDir: false,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        chat: resolve(__dirname, 'chat.html'),
        admin: resolve(__dirname, 'admin.html'),
        developer: resolve(__dirname, 'developer.html'),
        hardware: resolve(__dirname, 'hardware.html'),
        history: resolve(__dirname, 'history.html'),
      },
    },
  },
});
