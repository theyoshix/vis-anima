import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';

// Tauri expects a fixed dev-server port and serves the built files itself in production.
export default defineConfig({
  plugins: [react()],
  resolve: {
    // Use the workspace packages' TypeScript sources directly, so edits show up without a rebuild.
    conditions: ['vis-anima-source', ...defaultClientConditions],
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  // The authoring worker imports modules, so it is built as one too.
  worker: { format: 'es' },
  build: {
    target: 'es2023',
    sourcemap: true,
  },
});
