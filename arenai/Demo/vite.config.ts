import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    legacy(),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
