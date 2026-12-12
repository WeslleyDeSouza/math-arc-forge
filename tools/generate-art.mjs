// Generates the game's SVG artwork procedurally (seeded, so output is stable).
// Theme: paper-ball mayhem in a classroom.   Run with:  npm run art
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../apps/game/public/assets/', import.meta.url));
mkdirSync(out, { recursive: true });

/** mulberry32 — small deterministic PRNG. */
function prng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (v) => v.toFixed(1);
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
const CHALK = `font-family="'Segoe Print','Comic Sans MS','Bradley Hand',cursive"`;

// ───────────────────────── classroom wall (backdrop) ─────────────────────────
// 1920 × 1080; the bottom edge is the floor line.
function classroom() {
  const W = 1920;
  const H = 1080;
  const rand = prng(11);

  // Wainscot boards
  let boards = '';
  for (let x = 0; x < W; x += 96) {
    const shade = pick(rand, ['#7b5231', '#74492a', '#825838', '#6d4527']);
    boards += `<rect x="${x}" y="800" width="96" height="280" fill="${shade}"/>`;
    boards += `<rect x="${x}" y="800" width="3" height="280" fill="#3d2513" opacity="0.55"/>`;
    boards += `<rect x="${x + 3}" y="800" width="2" height="280" fill="#c79a6b" opacity="0.18"/>`;
    for (let i = 0; i < 3; i++) {
      const gx = x + 12 + rand() * 70;
      boards += `<path d="M${n(gx)} ${n(810 + rand() * 60)} q${n((rand() - 0.5) * 10)} 90 0 ${n(150 + rand() * 90)}" stroke="#3d2513" stroke-width="1.2" fill="none" opacity="0.22"/>`;
    }
  }

  // Chalk smudges on the board
  let smudges = '';
  for (let i = 0; i < 14; i++) {
    smudges += `<ellipse cx="${n(480 + rand() * 780)}" cy="${n(200 + rand() * 420)}" rx="${n(60 + rand() * 150)}" ry="${n(14 + rand() * 30)}" fill="#fff" opacity="${(0.02 + rand() * 0.035).toFixed(3)}" transform="rotate(${n((rand() - 0.5) * 30)} 860 410)"/>`;
  }

  // Clouds behind the window
  let clouds = '';
  for (let i = 0; i < 5; i++) {
    const cx = 1470 + rand() * 300;
    const cy = 190 + rand() * 250;
    const s = 22 + rand() * 22;
    clouds += `<g fill="#fff" opacity="0.9"><ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(s * 1.9)}" ry="${n(s * 0.7)}"/><circle cx="${n(cx - s * 0.6)}" cy="${n(cy - s * 0.4)}" r="${n(s * 0.7)}"/><circle cx="${n(cx + s * 0.4)}" cy="${n(cy - s * 0.6)}" r="${n(s * 0.9)}"/></g>`;
  }

  // Colourful book spines on a wall shelf
  let shelfBooks = '';
  let bx = 84;
  while (bx < 330) {
    const w = 14 + rand() * 16;
    const h = 70 + rand() * 44;
    const c = pick(rand, ['#e11d48', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#f97316', '#14b8a6']);
    shelfBooks += `<rect x="${n(bx)}" y="${n(520 - h)}" width="${n(w)}" height="${n(h)}" rx="2" fill="${c}" stroke="#1f2937" stroke-width="1.5"/>`;
    shelfBooks += `<rect x="${n(bx + 2)}" y="${n(520 - h + 10)}" width="${n(w - 4)}" height="5" fill="#fff" opacity="0.55"/>`;
    bx += w + 1;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d8f89"/><stop offset="1" stop-color="#3f6c69"/></linearGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/></radialGradient>
  <linearGradient id="board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#24554a"/><stop offset="1" stop-color="#173a32"/></linearGradient>
  <linearGradient id="frame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98048"/><stop offset="1" stop-color="#7a4d24"/></linearGradient>
  <linearGradient id="pane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4fb"/><stop offset="1" stop-color="#e3f4ff"/></linearGradient>
  <linearGradient id="beam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7d6" stop-opacity="0.22"/><stop offset="1" stop-color="#fff7d6" stop-opacity="0"/></linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.42"/></linearGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/>

<!-- shelf with books, left -->
${shelfBooks}
<rect x="70" y="520" width="280" height="14" rx="3" fill="url(#frame)" stroke="#3d2513" stroke-width="2"/>
<path d="M96 534 l0 26 M324 534 l0 26" stroke="#3d2513" stroke-width="6" stroke-linecap="round"/>

<!-- poster: Pythagoras -->
<g transform="rotate(-2 210 690)">
  <rect x="110" y="590" width="200" height="170" rx="4" fill="#fef3c7" stroke="#92400e" stroke-width="2"/>
  <path d="M150 720 L270 720 L150 630 Z" fill="#fca5a5" stroke="#7f1d1d" stroke-width="3" stroke-linejoin="round"/>
  <path d="M150 704 h16 v16" fill="none" stroke="#7f1d1d" stroke-width="2"/>
  <text x="210" y="748" text-anchor="middle" font-size="19" fill="#7f1d1d" ${CHALK}>a² + b² = c²</text>
  <circle cx="210" cy="598" r="5" fill="#ef4444"/>
</g>

<!-- chalkboard -->
<rect x="412" y="142" width="916" height="536" rx="10" fill="#000" opacity="0.25" transform="translate(8 10)"/>
<rect x="412" y="142" width="916" height="536" rx="10" fill="url(#frame)" stroke="#3d2513" stroke-width="3"/>
<rect x="436" y="166" width="868" height="488" rx="4" fill="url(#board)" stroke="#0d241f" stroke-width="3"/>
${smudges}
<g stroke="#f8fafc" fill="none" stroke-linecap="round" opacity="0.3">
  <path d="M520 600 H820 M540 620 V420" stroke-width="3"/>
  <path d="M812 593 l10 7 l-10 7 M533 430 l7 -10 l7 10" stroke-width="3"/>
  <path d="M550 600 Q670 330 790 600" stroke-width="3.5" stroke="#fde68a"/>
  <path d="M670 465 v135" stroke-width="2" stroke-dasharray="6 7"/>
  <path d="M600 430 L745 505" stroke-width="2.5" stroke="#fda4af"/>
</g>
<g fill="#f8fafc" opacity="0.34" ${CHALK}>
  <text x="900" y="250" font-size="40">f(x) = ax² + bx + c</text>
  <text x="900" y="318" font-size="34">f'(x) = 2ax + b</text>
  <text x="900" y="386" font-size="30" fill="#fde68a">S( −b/2a | f(−b/2a) )</text>
  <text x="900" y="452" font-size="30" fill="#fda4af">t(x) = f'(x₀)·(x − x₀) + f(x₀)</text>
  <text x="900" y="604" font-size="26" fill="#a7f3d0">Hausaufgaben: S. 42, Nr. 3–7</text>
  <text x="826" y="618" font-size="22">x</text><text x="520" y="424" font-size="22">y</text><text x="662" y="456" font-size="22" fill="#fde68a">S</text>
</g>
<rect x="430" y="672" width="880" height="16" rx="4" fill="#8a5a2b" stroke="#3d2513" stroke-width="2"/>
<g stroke="#1f2937" stroke-width="1"><rect x="520" y="663" width="44" height="9" rx="3" fill="#f8fafc"/><rect x="580" y="663" width="30" height="9" rx="3" fill="#fde68a"/><rect x="624" y="663" width="36" height="9" rx="3" fill="#fda4af"/></g>
<g><rect x="1150" y="650" width="92" height="22" rx="4" fill="#475569" stroke="#0f172a" stroke-width="2"/><rect x="1150" y="644" width="92" height="10" rx="3" fill="#b45309" stroke="#0f172a" stroke-width="2"/></g>

<!-- clock -->
<circle cx="1392" cy="178" r="54" fill="#0f172a" opacity="0.3" transform="translate(5 7)"/>
<circle cx="1392" cy="178" r="54" fill="#f8fafc" stroke="#1f2937" stroke-width="7"/>
<g stroke="#1f2937" stroke-linecap="round"><path d="M1392 132 v10 M1392 214 v10 M1346 178 h10 M1428 178 h10" stroke-width="4"/><path d="M1392 178 L1392 146" stroke-width="5"/><path d="M1392 178 L1418 192" stroke-width="5"/><path d="M1392 178 L1374 206" stroke-width="2" stroke="#ef4444"/></g>
<circle cx="1392" cy="178" r="5" fill="#ef4444"/>

<!-- window -->
<rect x="1436" y="130" width="392" height="500" rx="8" fill="#000" opacity="0.22" transform="translate(8 10)"/>
<rect x="1436" y="130" width="392" height="500" rx="8" fill="#f1ece0" stroke="#8d8672" stroke-width="3"/>
<rect x="1456" y="150" width="352" height="460" fill="url(#pane)"/>
${clouds}
<path d="M1456 610 V520 q40 -70 90 -30 q30 -60 90 -20 q50 -50 90 10 q50 -20 82 30 V610 Z" fill="#4ade80"/>
<path d="M1456 610 V560 q60 -40 120 -10 q70 -40 130 0 q60 -30 102 10 V610 Z" fill="#16a34a"/>
<path d="M1456 150 h352 v460 h-352 Z" fill="none" stroke="#8d8672" stroke-width="2"/>
<rect x="1624" y="150" width="16" height="460" fill="#f1ece0" stroke="#8d8672" stroke-width="2"/>
<rect x="1456" y="368" width="352" height="14" fill="#f1ece0" stroke="#8d8672" stroke-width="2"/>
<rect x="1420" y="626" width="424" height="20" rx="5" fill="#f1ece0" stroke="#8d8672" stroke-width="3"/>
<g fill="#fff" opacity="0.28"><path d="M1470 164 l70 0 l-110 190 l-0 -70 Z" transform="translate(40 0)"/><path d="M1660 400 l50 0 l-70 190 l-20 0 Z"/></g>
<path d="M1456 150 L1808 150 L1500 1080 L640 1080 Z" fill="url(#beam)"/>

<!-- wainscot -->
${boards}
<rect y="778" width="${W}" height="26" fill="#a06b3d" stroke="#3d2513" stroke-width="2"/>
<rect y="780" width="${W}" height="5" fill="#e0b98b" opacity="0.5"/>
<rect y="804" width="${W}" height="14" fill="#000" opacity="0.22"/>
<rect y="1040" width="${W}" height="40" fill="#5a3a22" stroke="#3d2513" stroke-width="2"/>
<rect y="880" width="${W}" height="200" fill="url(#floorShade)"/>
<rect width="${W}" height="${H}" fill="url(#vignette)"/>
</svg>`;
}

// ───────────────────────── wooden floor ─────────────────────────
// 1920 × 240. The floor line is at y = 24 (TOP); above it the image is transparent.
function floor() {
  const W = 1920;
  const H = 240;
  const TOP = 24;
  const rand = prng(5);
  let planks = '';
  let y = TOP;
  let row = 0;
  while (y < H) {
    const h = 22 + row * 9; // rows grow towards the viewer: cheap perspective
    let x = -rand() * 300;
    while (x < W) {
      const w = 260 + rand() * 280;
      const c = pick(rand, ['#c08a52', '#b47c46', '#c9955d', '#a8713f', '#bb8650']);
      planks += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}"/>`;
      planks += `<rect x="${n(x)}" y="${n(y)}" width="2.5" height="${n(h)}" fill="#4a2c14" opacity="0.6"/>`;
      for (let i = 0; i < 3; i++) {
        const gy = y + 4 + rand() * (h - 8);
        planks += `<path d="M${n(x + 10 + rand() * 40)} ${n(gy)} q${n(w * 0.3)} ${n((rand() - 0.5) * 6)} ${n(w * 0.7)} 0" stroke="#5c3719" stroke-width="1.1" fill="none" opacity="0.25"/>`;
      }
      x += w;
    }
    planks += `<rect x="0" y="${n(y)}" width="${W}" height="2.5" fill="#4a2c14" opacity="0.65"/>`;
    planks += `<rect x="0" y="${n(y + 2.5)}" width="${W}" height="2" fill="#f1cfa0" opacity="0.22"/>`;
    y += h;
    row++;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="depth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.28"/><stop offset="0.25" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></linearGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0.3" stop-color="#fff" stop-opacity="0"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.8" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
${planks}
<rect y="${TOP}" width="${W}" height="${H - TOP}" fill="url(#sheen)"/>
<rect y="${TOP}" width="${W}" height="${H - TOP}" fill="url(#depth)"/>
<rect y="${TOP - 1}" width="${W}" height="3" fill="#f6dcb5" opacity="0.8"/>
</svg>`;
}

// ───────────────────────── ammunition ─────────────────────────
// All three: 160 × 160, physics circle = centre (80,80), r 44.

/** A crumpled sheet of squared paper: random facets inside an irregular outline. */
function paperBall() {
  const rand = prng(21);
  const outline = [];
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = 39 + rand() * 9;
    outline.push([80 + Math.cos(a) * r, 80 + Math.sin(a) * r]);
  }
  const inner = [];
  const M = 8;
  for (let i = 0; i < M; i++) {
    const a = (i / M) * Math.PI * 2 + 0.3;
    const r = 17 + rand() * 9;
    inner.push([80 + Math.cos(a) * r, 80 + Math.sin(a) * r]);
  }
  const centre = [76 + rand() * 8, 76 + rand() * 8];
  const light = [-0.6, -0.8]; // light from the top left
  const shade = (pts) => {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length - 80;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length - 80;
    const lit = (cx * light[0] + cy * light[1]) / 48 + (rand() - 0.5) * 0.7;
    const v = Math.round(Math.max(150, Math.min(255, 222 + lit * 46)));
    return `rgb(${v - 6},${v - 2},${Math.min(255, v + 4)})`;
  };
  const poly = (pts) => `<path d="M${pts.map((p) => `${n(p[0])} ${n(p[1])}`).join(' L')} Z" fill="${shade(pts)}" stroke="#94a3b8" stroke-width="1" stroke-linejoin="round"/>`;
  let facets = '';
  for (let i = 0; i < N; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % N];
    const k = inner[Math.floor(((i + 0.5) / N) * M) % M];
    facets += poly([a, b, k]);
    if (i % 2 === 1) facets += poly([b, k, inner[(Math.floor(((i + 0.5) / N) * M) + 1) % M]]);
  }
  for (let i = 0; i < M; i++) facets += poly([inner[i], inner[(i + 1) % M], centre]);
  let grid = '';
  for (let i = 0; i < 9; i++) {
    const o = 28 + i * 13;
    grid += `<path d="M${o} 20 q${n((rand() - 0.5) * 30)} 60 ${n((rand() - 0.5) * 24)} 120 M20 ${o} q60 ${n((rand() - 0.5) * 30)} 120 ${n((rand() - 0.5) * 24)}" stroke="#60a5fa" stroke-width="1.1" fill="none" opacity="0.5"/>`;
  }
  const d = `M${outline.map((p) => `${n(p[0])} ${n(p[1])}`).join(' L')} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
<defs><clipPath id="ball"><path d="${d}"/></clipPath>
<radialGradient id="shade" cx="0.35" cy="0.3" r="0.8"><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1e293b" stop-opacity="0.38"/></radialGradient></defs>
<ellipse cx="84" cy="88" rx="44" ry="42" fill="#000" opacity="0.18"/>
<g clip-path="url(#ball)">${facets}${grid}<rect width="160" height="160" fill="url(#shade)"/></g>
<path d="${d}" fill="none" stroke="#334155" stroke-width="3" stroke-linejoin="round"/>
</svg>`;
}

/** Paper plane seen from the side, nose pointing right. */
const paperPlane = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
<defs><clipPath id="wing"><path d="M152 80 L10 40 L52 84 Z"/></clipPath></defs>
<path d="M150 88 L16 52 L50 124 Z" fill="#000" opacity="0.14"/>
<path d="M152 80 L52 84 L44 126 Z" fill="#94a3b8" stroke="#334155" stroke-width="3" stroke-linejoin="round"/>
<path d="M152 80 L44 126 L72 92 Z" fill="#e2e8f0" stroke="#334155" stroke-width="3" stroke-linejoin="round"/>
<path d="M152 80 L10 40 L52 84 Z" fill="#f8fafc" stroke="#334155" stroke-width="3" stroke-linejoin="round"/>
<g clip-path="url(#wing)" stroke="#60a5fa" stroke-width="1.1" opacity="0.5">
  <path d="M20 30 L70 100 M40 30 L90 100 M60 30 L110 100 M80 30 L130 100 M100 30 L150 100 M0 30 L50 100"/>
  <path d="M0 52 L160 76 M0 64 L160 88 M0 40 L160 64"/>
</g>
<path d="M152 80 L52 84" stroke="#334155" stroke-width="2"/>
</svg>`;

/** Two-tone eraser with a paper sleeve. */
const eraser = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
<defs>
  <linearGradient id="pink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fda4af"/><stop offset="1" stop-color="#e11d48"/></linearGradient>
  <linearGradient id="blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93c5fd"/><stop offset="1" stop-color="#2563eb"/></linearGradient>
  <linearGradient id="sleeve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
</defs>
<g transform="rotate(-14 80 80)">
  <rect x="30" y="56" width="104" height="56" rx="10" fill="#000" opacity="0.2"/>
  <rect x="26" y="50" width="62" height="56" rx="10" fill="url(#pink)" stroke="#4c0519" stroke-width="3"/>
  <rect x="72" y="50" width="62" height="56" rx="10" fill="url(#blue)" stroke="#172554" stroke-width="3"/>
  <rect x="52" y="46" width="56" height="64" rx="4" fill="url(#sleeve)" stroke="#334155" stroke-width="3"/>
  <path d="M62 62 h36 M62 72 h36" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>
  <path d="M62 90 l8 -9 l8 9 l8 -9 l8 9" stroke="#e11d48" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M33 58 h14 M118 58 h10" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
</g>
</svg>`;

// ───────────────────────── targets ─────────────────────────
/** Target sticker; the physics circle corresponds to r = 54 around (80,80). */
const bullseye = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
<defs><radialGradient id="gloss" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<circle cx="84" cy="86" r="56" fill="#000" opacity="0.25"/>
<circle cx="80" cy="80" r="56" fill="#f8fafc" stroke="#1f2937" stroke-width="4"/>
<circle cx="80" cy="80" r="45" fill="#ef4444"/><circle cx="80" cy="80" r="33" fill="#f8fafc"/>
<circle cx="80" cy="80" r="21" fill="#ef4444"/><circle cx="80" cy="80" r="9" fill="#fde047" stroke="#1f2937" stroke-width="2"/>
<circle cx="80" cy="80" r="56" fill="url(#gloss)"/>
<path d="M68 12 l24 0 l-4 14 l-16 0 Z" fill="#fde68a" stroke="#92400e" stroke-width="2" opacity="0.95"/>
</svg>`;

/**
 * Waste-paper bin, 170 × 180, 100 px per world unit: the opening runs from
 * (10,10) to (160,10), the base from (35,170) to (135,170).
 */
function bin() {
  let mesh = '';
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    mesh += `<path d="M${n(10 + 150 * t)} 12 L${n(35 + 100 * t)} 170" stroke="#1e293b" stroke-width="2" opacity="0.55"/>`;
  }
  for (let i = 1; i < 6; i++) {
    const y = 10 + i * 27;
    const inset = 25 * ((y - 10) / 160);
    mesh += `<path d="M${n(10 + inset)} ${y} Q85 ${y + 7} ${n(160 - inset)} ${y}" stroke="#1e293b" stroke-width="2" fill="none" opacity="0.55"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="170" height="180" viewBox="0 0 170 180">
<defs>
  <linearGradient id="can" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#94a3b8"/><stop offset="0.35" stop-color="#e2e8f0"/><stop offset="1" stop-color="#475569"/></linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cbd5e1"/><stop offset="0.4" stop-color="#fff"/><stop offset="1" stop-color="#64748b"/></linearGradient>
</defs>
<ellipse cx="85" cy="172" rx="62" ry="7" fill="#000" opacity="0.3"/>
<ellipse cx="85" cy="12" rx="74" ry="9" fill="#0f172a" opacity="0.6"/>
<path d="M10 10 L160 10 L135 170 L35 170 Z" fill="url(#can)" opacity="0.6"/>
${mesh}
<path d="M10 10 L35 170 L135 170 L160 10" fill="none" stroke="#1e293b" stroke-width="5" stroke-linejoin="round"/>
<path d="M36 164 H134" stroke="#1e293b" stroke-width="10" stroke-linecap="round"/>
<path d="M8 10 Q85 24 162 10" fill="none" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>
<path d="M8 10 Q85 24 162 10" fill="none" stroke="url(#rim)" stroke-width="6" stroke-linecap="round"/>
</svg>`;
}

// ───────────────────────── launcher ─────────────────────────
// A ruler with two pencils taped on as a fork. Fork centre (band) at (80,44),
// pencil tips at x = 36 and x = 124, foot at y = 320.
function launcher() {
  let ticks = '';
  for (let y = 196; y < 312; y += 8) {
    const long = ((y - 196) / 8) % 5 === 0;
    ticks += `<path d="M68 ${y} h${long ? 12 : 7}" stroke="#713f12" stroke-width="1.6"/>`;
  }
  const pencil = (x, tilt, body, dark) => `<g transform="rotate(${tilt} 80 196)">
  <rect x="${x - 9}" y="62" width="18" height="140" fill="${body}" stroke="#1f2937" stroke-width="2.5"/>
  <rect x="${x - 3}" y="62" width="6" height="140" fill="${dark}" opacity="0.45"/>
  <path d="M${x - 9} 62 L${x} 30 L${x + 9} 62 Z" fill="#f5d0a9" stroke="#1f2937" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M${x - 3.4} 42 L${x} 30 L${x + 3.4} 42 Z" fill="#1f2937"/>
  <rect x="${x - 9}" y="188" width="18" height="12" fill="#cbd5e1" stroke="#1f2937" stroke-width="2.5"/>
</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="320" viewBox="0 0 160 320">
<defs><linearGradient id="ruler" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fde047"/><stop offset="0.6" stop-color="#facc15"/><stop offset="1" stop-color="#ca8a04"/></linearGradient></defs>
<ellipse cx="80" cy="314" rx="44" ry="6" fill="#000" opacity="0.3"/>
${pencil(80, -17.5, '#ef4444', '#7f1d1d')}
${pencil(80, 17.5, '#3b82f6', '#1e3a8a')}
<rect x="66" y="176" width="28" height="140" rx="3" fill="url(#ruler)" stroke="#713f12" stroke-width="2.5"/>
${ticks}
<g stroke="#a8a29e" stroke-width="1.5"><rect x="58" y="182" width="44" height="18" rx="3" fill="#f5f5f4" opacity="0.92" transform="rotate(-6 80 191)"/><rect x="58" y="204" width="44" height="14" rx="3" fill="#f5f5f4" opacity="0.92" transform="rotate(5 80 211)"/></g>
<rect x="56" y="300" width="48" height="16" rx="4" fill="#78716c" stroke="#1c1917" stroke-width="2.5"/>
</svg>`;
}

const files = {
  'classroom.svg': classroom(),
  'floor.svg': floor(),
  'paper.svg': paperBall(),
  'plane.svg': paperPlane,
  'eraser.svg': eraser,
  'bullseye.svg': bullseye,
  'bin.svg': bin(),
  'launcher.svg': launcher(),
};
for (const [name, svg] of Object.entries(files)) {
  writeFileSync(out + name, svg);
  console.log(`${name}  ${(svg.length / 1024).toFixed(1)} kB`);
}
