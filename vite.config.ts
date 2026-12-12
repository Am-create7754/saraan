import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GH_PAGES=1 builds for https://am-create7754.github.io/saraan/ ; otherwise the site is served from "/".
export default defineConfig({
  base: process.env.GH_PAGES ? '/saraan/' : '/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          pdf: ['jspdf'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
