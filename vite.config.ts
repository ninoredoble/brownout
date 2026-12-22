import { defineConfig } from 'vite';

// three.js alone is over Vite's default warning size; compressed, the whole game is about 175 KB.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 700 } });
