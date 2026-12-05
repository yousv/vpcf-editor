import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  build: {
    target: ['es2021', 'chrome100', 'safari13'],
    minify: true,
    rollupOptions: {
      output: {
        manualChunks: (FilePath) => {
          if (FilePath.includes('node_modules/react') || FilePath.includes('node_modules/react-dom')) return 'react';
          if (FilePath.includes('node_modules/zustand')) return 'zustand';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/Test/Setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
