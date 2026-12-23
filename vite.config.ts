import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mkcert from 'vite-plugin-mkcert';
import { resolve } from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), mkcert()],

  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },

  server: {
    https: true as any,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/azurite': {
        target: 'http://localhost:10000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/azurite/, ''),
      },
    },
  },
  base: '/',
  build: {
    target: 'es2022',
  },
  esbuild: { keepNames: true },
  optimizeDeps: {
    esbuildOptions: {
      target: 'es2022',
    },
  },
  preview: {
    host: '0.0.0.0',
  },
});
