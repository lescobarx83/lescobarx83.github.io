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
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/three/') ||
            id.includes('node_modules/three-stdlib/') ||
            id.includes('node_modules/troika-') ||
            id.includes('node_modules/maath/') ||
            id.includes('node_modules/meshline/') ||
            id.includes('node_modules/camera-controls/')
          ) {
            return 'three-vendor';
          }
        },
      },
    },
  },
});
