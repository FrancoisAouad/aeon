// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import svgr from 'vite-plugin-svgr';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  // **REMOVE THE 'root' PROPERTY**
  // root: path.resolve(__dirname, 'public'),

  plugins: [react(), svgr()],
  resolve: {
    // Allows you to use absolute imports like import MyComponent from '@/components/MyComponent'
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173, // Customize your dev port
    open: true, // Automatically opens the browser
  },
  // Keep the publicDir setting as 'public' since you are likely referencing assets from there.
  publicDir: 'public',
  base: '/',
  build: {
    outDir: 'dist', // Standard output directory for production build
  },
});
