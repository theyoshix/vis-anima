import { defineConfig } from 'vitest/config';

/** Resolve workspace packages to their TypeScript source, so tests never run stale builds. */
const conditions = ['vis-anima-source'];

export default defineConfig({
  resolve: { conditions },
  ssr: { resolve: { conditions, externalConditions: conditions } },
  test: {
    include: ['packages/*/src/**/*.test.ts', 'apps/studio/src/**/*.test.ts'],
  },
});
