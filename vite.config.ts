import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/* В режиме разработки /p/... (скрытая QR-страница) открывается из qr.html.
   На проде за это отвечает пререндер: он кладёт готовый HTML в dist/p/. */
const qrDevEntry = (): Plugin => ({
  name: 'qr-dev-entry',
  configureServer(server) {
    server.middlewares.use((req: { url?: string }, _res, next) => {
      if (req.url && /^\/p\/[\w-]+\/?(\?.*)?$/.test(req.url)) req.url = '/qr.html';
      next();
    });
  },
});

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), qrDevEntry()],
  server: {
    port: 5173,
    host: true
  },
  build: {
    // манифест нужен пререндеру: по нему он находит файлы страниц для modulepreload
    manifest: !isSsrBuild,
    // SSR-сборка (пререндер) держит react внешним модулем — входы и manualChunks только для клиента
    rollupOptions: isSsrBuild
      ? {}
      : {
          input: { main: 'index.html', qr: 'qr.html' },
          output: {
            manualChunks: {
              'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            },
          },
        },
  },
}));
