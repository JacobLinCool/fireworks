import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [svelte()],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  // 開發時 API 由 wrangler dev 提供
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
