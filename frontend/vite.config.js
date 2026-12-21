import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The production build goes straight into Spring Boot's classpath (target/classes/static/app),
// so `mvn package` produces a single jar serving both the API and this application under /app.
// In development (`npm run dev`), Vite proxies the API and the session endpoints to Spring Boot on :8080.
const backend = process.env.STAGEFLOW_BACKEND ?? 'http://localhost:8080';

export default defineConfig({
  base: '/app/',
  plugins: [react()],
  build: {
    outDir: '../target/classes/static/app',
    emptyOutDir: true,
  },
  server: {
    fs: { allow: ['..'] },
    port: 5173,
    proxy: {
      '/api': backend,
      '/login': backend,
      '/logout': backend,
      '/favicon.svg': backend,
    },
  },
});
