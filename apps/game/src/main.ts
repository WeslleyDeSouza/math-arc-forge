import { Application, Assets, type Texture } from 'pixi.js';
import { Game, type GameTextures } from './game';
import { Interface } from './ui';

const TEXTURES: Record<keyof GameTextures, number> = {
  // name → rasterisation resolution (SVGs are rendered once at load time)
  classroom: 1,
  floor: 1,
  paper: 2,
  plane: 2,
  eraser: 2,
  bullseye: 2,
  bin: 2,
  launcher: 2,
};

async function main(): Promise<void> {
  const app = new Application();
  await app.init({
    resizeTo: window,
    background: 0x3f6c69,
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
  });
  document.body.prepend(app.canvas);

  const names = Object.keys(TEXTURES) as (keyof GameTextures)[];
  const loaded = await Promise.all(
    names.map((name) => Assets.load<Texture>({ src: `assets/${name}.svg`, data: { resolution: TEXTURES[name] } })),
  );
  const textures = Object.fromEntries(names.map((name, i) => [name, loaded[i]])) as GameTextures;

  new Interface(new Game(app, textures));
}

main().catch((error) => {
  console.error(error);
  document.body.innerHTML = `<pre style="color:#fca5a5;padding:24px;font:14px monospace">${String(error)}</pre>`;
});
