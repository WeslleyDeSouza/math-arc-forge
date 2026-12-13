import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));

/** Shared by vite.config.mjs and vitest.config.mjs — mirror of tsconfig "paths". */
export const alias = {
  '@arcforge/math': path('./libs/math/index.ts'),
  '@arcforge/physics': path('./libs/physics/index.ts'),
  '@arcforge/learning': path('./libs/learning/index.ts'),
  '@arcforge/statistics': path('./libs/statistics/index.ts'),
  '@arcforge/probability': path('./libs/probability/index.ts'),
  '@arcforge/renderer': path('./libs/renderer/pixi/index.ts'),
};

export const root = path('.');
