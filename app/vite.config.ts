import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [preact(), tailwindcss()],
  server: {
    port: 5180,
    proxy: { '/api': 'http://127.0.0.1:3040' },
  },
  test: { include: ['src/**/*.test.ts'] },
});
