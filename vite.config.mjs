import { defineConfig } from 'vite';
import { alias, root } from './aliases.mjs';

export default defineConfig({
  root: 'apps/game',
  base: './',
  resolve: { alias },
  build: { outDir: `${root}/dist`, emptyOutDir: true },
});
