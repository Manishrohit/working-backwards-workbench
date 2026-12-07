import { defineConfig } from 'vite';
export default defineConfig({ build: { outDir: 'dist', target: ['es2019', 'chrome80', 'safari13', 'firefox78', 'edge88'] } });
