import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content Security Policy, injected into index.html for production builds only
 * (the dev server needs inline scripts for hot reload). GitHub Pages cannot send
 * HTTP security headers, so the policy is delivered as a <meta> tag.
 * See SECURITY.md for what each rule does.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // React/Framer set inline styles for animations; no inline scripts are allowed
  "img-src 'self' data: blob:", // data:/blob: = 3D snapshots, tile canvases and customer photo uploads (never sent anywhere)
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  'frame-src https://www.google.com https://maps.google.com', // the showroom map embed only
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "manifest-src 'self'",
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = (): Plugin => ({
  name: 'saaran-security-meta',
  apply: 'build',
  transformIndexHtml(html) {
    return html.replace(
      '<head>',
      `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`,
    );
  },
});

const CHUNKS: Record<string, string[]> = {
  three: ['three', '@react-three/fiber', '@react-three/drei'],
  pdf: ['jspdf'],
  motion: ['framer-motion'],
};

// GH_PAGES=1 builds for https://am-create7754.github.io/saraan/ ; otherwise the site is served from "/".
export default defineConfig({
  base: process.env.GH_PAGES ? '/saraan/' : '/',
  plugins: [react(), securityHeaders()],
  build: {
    sourcemap: false, // never publish readable source maps
    assetsInlineLimit: 0, // keep fonts as files: the CSP does not allow data: fonts
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          for (const [name, pkgs] of Object.entries(CHUNKS)) if (pkgs.some((p) => id.includes(`/node_modules/${p}/`))) return name;
          return undefined;
        },
      },
    },
  },
});
