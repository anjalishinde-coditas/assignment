import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/**
 * Read only PORT from the repo-root .env so the proxy targets our API. Vite's loadEnv
 * is avoided on purpose: it picks up NODE_ENV=development from that file and makes
 * production builds bundle React's development code.
 */
function apiPort(): string {
  const file = fileURLToPath(new URL('../../.env', import.meta.url));
  const match = existsSync(file) ? /^PORT=(\d+)/m.exec(readFileSync(file, 'utf8')) : null;
  return process.env.PORT ?? match?.[1] ?? '4000';
}

export default defineConfig(() => {
  const env = { PORT: apiPort() };

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5190,
      strictPort: true,
      // Same-origin /api calls in development keep cookies simple.
      proxy: {
        '/api': { target: `http://localhost:${env.PORT ?? 4000}`, changeOrigin: true },
      },
    },
    test: {
      include: ['src/**/*.test.{ts,tsx}'],
    },
  };
});
