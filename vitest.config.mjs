import { defineConfig } from 'vitest/config';
import { alias } from './aliases.mjs';

export default defineConfig({
  resolve: { alias },
  test: { include: ['libs/**/*.test.ts', 'apps/**/*.test.ts'] },
});
