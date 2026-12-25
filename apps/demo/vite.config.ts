// The demo runs the player from source, like the Studio does.
import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  resolve: { conditions: ['vis-anima-source', ...defaultClientConditions] },
  server: { port: 1421, strictPort: true },
  build: { target: 'es2023' },
});
