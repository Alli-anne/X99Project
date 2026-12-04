import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'easy-design-local-reset',
    configureServer(server) {
      server.middlewares.use('/__easy-design/reset-browser-data', (request, response) => {
        if (request.method !== 'POST') { response.statusCode = 405; response.end(); return; }
        if (request.headers.origin && request.headers.origin !== `http://${request.headers.host}`) {
          response.statusCode = 403; response.end(); return;
        }
        response.setHeader('Clear-Site-Data', '"cache", "cookies"');
        response.setHeader('Cache-Control', 'no-store');
        response.statusCode = 204;
        response.end();
      });
    },
  }],
  server: {
    host: 'localhost',
    port: 3000,
    strictPort: true,
    watch: {
      usePolling: true,
    },
  },
});
