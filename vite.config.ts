import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './', // works from a sub-folder too, such as GitHub Pages
  plugins: [react(), tailwindcss()],
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 2000 }, // Phaser alone is over 1 MB
  test: { include: ['tests/**/*.test.ts'] },
});
