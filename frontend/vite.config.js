
import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const DEV_ROUTES = {
  '/customer-support': '/customer-support/chat.html',
  '/customer-support/': '/customer-support/chat.html',
  '/customer-support/manage-support': '/customer-support/admin.html',
  '/customer-support/manage-support/': '/customer-support/admin.html',
  '/customer-support/manage-support/admin': '/customer-support/admin.html',
  '/customer-support/manage-support/support': '/customer-support/admin.html',
  '/customer-support/manage-support/developer': '/customer-support/developer.html',
  '/customer-support/manage-support/hardware': '/customer-support/hardware.html',
  '/customer-support/history': '/customer-support/history.html',
};

function devRoutePlugin() {
  return {
    name: 'dev-route-rewrite',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        const target = DEV_ROUTES[urlPath];
        if (target) {
          const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
          req.url = target + qs;
        }
        next();
      });
    },
    transformIndexHtml(html) {
      return html.replace(
        /\bhref="\/(styles\/|images\/|manifest[^"]*)/g,
        'href="/customer-support/$1'
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), devRoutePlugin()],
  base: '/customer-support/',
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
      '/hubs': { target: 'http://localhost:3000', ws: true },
    },
  },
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
