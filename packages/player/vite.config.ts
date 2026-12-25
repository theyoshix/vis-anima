// Builds the standalone bundle: one ES module with the player and everything
// it uses (core, renderer, bridge, fflate) inlined, for apps that want a single
// file or a <script type="module"> tag. Apps with their own bundler can import
// `@vis-anima/player` directly instead.
import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  resolve: { conditions: ['vis-anima-source', ...defaultClientConditions] },
  build: {
    target: 'es2023',
    outDir: 'dist-bundle',
    sourcemap: true,
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: () => 'vis-anima-player.js',
    },
  },
});
