import { MODE_MULTIPLIER, num, starsFor, type Game, type Mode } from './game';
import { AMMO, CATEGORIES, LEVELS } from './levels';

// ───────────────────────── progress (gamification) ─────────────────────────

interface LevelProgress {
  stars: number;
  xp: number;
}

const STORAGE_KEY = 'arcforge-progress-v1';
const MAX_XP_PER_LEVEL = 3 * 10 * MODE_MULTIPLIER.formula;

const RANKS: [minXp: number, title: string][] = [
  [0, 'Erstklässler'],
  [60, 'Zettelwerfer'],
  [180, 'Kurvenkenner'],
  [360, 'Tangenten-Ass'],
  [540, 'Parabel-Profi'],
];

function loadProgress(): Record<string, LevelProgress> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

const MODES: { id: Mode; title: string; text: string }[] = [
  { id: 'free', title: 'Frei zielen', text: 'Ziehen oder Pfeiltasten, mit Live-Vorschau der Kurve. Zum Ausprobieren.' },
  { id: 'solution', title: 'Lösung eingeben', text: 'Du rechnest auf Papier und tippst nur α und v₀ ein. Keine Vorschau.' },
  { id: 'formula', title: 'Formel eingeben', text: 'Du tippst die Funktion f(x) ein. Der Wurf wird daraus abgeleitet.' },
];

/** Accepts "1,5", "−0.07" and simple fractions such as "4/3". */
export function parseNumber(text: string): number {
  const clean = text.trim().replace(/,/g, '.').replace(/[−–]/g, '-');
  if (clean === '') return NaN;
  const parts = clean.split('/');
  if (parts.length === 2) return Number(parts[0]) / Number(parts[1]);
  return Number(clean);
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

/**
 * Everything that is not drawn on the canvas: the menu (game mode, categories,
 * levels, progress) and the answer panel for the two "calculate first" modes.
 */
export class Interface {
  private progress = loadProgress();
  private category = 0;
  private readonly menu = el('div', 'menu');
  private readonly answer = el('div', 'answer');
  private readonly menuButton = el('button', 'menu-button', '☰ Menü');
  private answerKey = '';

  constructor(private readonly game: Game) {
    document.body.append(this.menu, this.answer, this.menuButton);
    this.menuButton.onclick = () => this.openMenu();
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.menu.classList.contains('open')) this.closeMenu();
      else this.openMenu();
    });

    game.onChange = () => this.renderAnswer();
    game.onFinished = () => this.openMenu();
    game.onSolved = (levelIndex, attempts) => {
      const stars = starsFor(attempts);
      const xp = stars * 10 * MODE_MULTIPLIER[game.mode];
      const key = LEVELS[levelIndex].title;
      const best = this.progress[key] ?? { stars: 0, xp: 0 };
      this.progress[key] = { stars: Math.max(best.stars, stars), xp: Math.max(best.xp, xp) };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    };
    this.openMenu();
  }

  // ───────────────────────── menu ─────────────────────────

  private openMenu(): void {
    this.game.paused = true;
    this.menu.classList.add('open');
    this.renderMenu();
    this.renderAnswer();
  }

  private closeMenu(): void {
    this.game.paused = false;
    this.menu.classList.remove('open');
    this.renderAnswer();
  }

  private renderMenu(): void {
    const totalXp = Object.values(this.progress).reduce((sum, p) => sum + p.xp, 0);
    const maxXp = LEVELS.length * MAX_XP_PER_LEVEL;
    const rankIndex = RANKS.reduce((best, [min], i) => (totalXp >= min ? i : best), 0);
    const next = RANKS[rankIndex + 1];

    const card = el('div', 'menu-card');
    const head = el('header');
    const brand = el('div');
    brand.append(el('h1', '', 'ArcForge'), el('p', 'tagline', 'Mathematics in Motion — jede Aufgabe ist ein Wurf.'));
    const rank = el('div', 'rank');
    rank.append(
      el('strong', '', RANKS[rankIndex][1]),
      el('span', '', `${totalXp} / ${maxXp} XP${next ? `  ·  noch ${next[0] - totalXp} XP bis „${next[1]}“` : ''}`),
    );
    const bar = el('div', 'bar');
    const fill = el('i');
    fill.style.width = `${(100 * totalXp) / maxXp}%`;
    bar.append(fill);
    rank.append(bar);
    head.append(brand, rank);

    // Game modes
    const modes = el('div', 'modes');
    for (const mode of MODES) {
      const button = el('button', this.game.mode === mode.id ? 'mode active' : 'mode');
      button.append(el('strong', '', mode.title), el('small', '', `×${MODE_MULTIPLIER[mode.id]} XP`), el('span', '', mode.text));
      button.onclick = () => {
        this.game.setMode(mode.id);
        this.renderMenu();
      };
      modes.append(button);
    }

    // Categories on the left, their levels on the right
    const body = el('div', 'menu-body');
    const categories = el('div', 'categories');
    CATEGORIES.forEach((category, i) => {
      const levels = LEVELS.filter((level) => level.topic === category.title);
      const stars = levels.reduce((sum, level) => sum + (this.progress[level.title]?.stars ?? 0), 0);
      const button = el('button', `category${i === this.category ? ' active' : ''}${levels.length ? '' : ' locked'}`);
      const info = el('div');
      info.append(el('strong', '', category.title), el('span', '', category.subtitle));
      button.append(el('b', '', String(i + 1)), info, el('em', '', levels.length ? `★ ${stars}/${levels.length * 3}` : 'bald'));
      button.onclick = () => {
        this.category = i;
        this.renderMenu();
      };
      categories.append(button);
    });

    const levels = el('div', 'levels');
    const category = CATEGORIES[this.category];
    levels.append(el('h2', '', `${this.category + 1} · ${category.title}`));
    const inCategory = LEVELS.map((level, index) => ({ level, index })).filter(({ level }) => level.topic === category.title);
    if (inCategory.length === 0) {
      levels.append(el('p', 'empty', `In Entwicklung: ${category.subtitle}. Diese Kategorie folgt in einer späteren Phase.`));
    }
    for (const { level, index } of inCategory) {
      const done = this.progress[level.title];
      const button = el('button', 'level');
      const info = el('div');
      const ammo = level.ammo.map((kind) => AMMO[kind].name).join(' · ');
      info.append(el('strong', '', level.title), el('span', '', level.source ? `${ammo}  ·  📘 ${level.source}` : ammo));
      const stars = done?.stars ?? 0;
      button.append(el('b', '', `Aufgabe ${index + 1}`), info, el('em', '', '★'.repeat(stars) + '☆'.repeat(3 - stars)));
      button.onclick = () => {
        this.game.loadLevel(index);
        this.closeMenu();
      };
      levels.append(button);
    }

    body.append(categories, levels);
    card.append(head, el('h3', '', 'Spielart'), modes, el('h3', '', 'Kategorie & Aufgabe'), body);
    this.menu.replaceChildren(card);
  }

  // ───────────────────────── answer panel ─────────────────────────

  private renderAnswer(): void {
    const game = this.game;
    const visible = !game.paused && game.mode !== 'free' && game.phase !== 'solved';
    this.answer.classList.toggle('open', visible);
    this.menuButton.style.display = game.paused ? 'none' : '';
    if (!visible) {
      this.answerKey = '';
      return;
    }
    // Rebuild only when the form itself changes, so typed values survive a missed throw.
    const linear = game.effectiveGravity === 0;
    const key = `${game.mode}|${game.levelIndex}|${linear}`;
    const waiting = game.phase !== 'aiming';
    this.answer.classList.toggle('waiting', waiting);
    if (key === this.answerKey) return;
    this.answerKey = key;

    const form = el('form');
    const message = el('p', 'message');
    const field = (label: string, placeholder: string, locked?: string): HTMLInputElement => {
      const input = el('input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.placeholder = placeholder;
      input.autocomplete = 'off';
      if (locked !== undefined) {
        input.value = locked;
        input.disabled = true;
      }
      form.append(el('label', '', label), input);
      return input;
    };

    let submit: () => string | null;
    if (game.mode === 'solution') {
      const lock = game.level.lockAngle;
      const angle = field('α =', 'Winkel in °', lock === undefined ? undefined : String(lock));
      form.append(el('label', '', '°'));
      const speed = field('v₀ =', 'Geschwindigkeit');
      submit = () => game.launchFromSolution(parseNumber(angle.value), parseNumber(speed.value));
    } else if (linear) {
      form.append(el('label', 'fx', 'f(x) ='));
      const m = field('', 'm');
      const b = field('· x +', 'b');
      submit = () => game.launchFromFunction(0, parseNumber(m.value), parseNumber(b.value));
    } else {
      form.append(el('label', 'fx', 'f(x) ='));
      const a = field('', 'a');
      const b = field('· x² +', 'b');
      const c = field('· x +', 'c');
      submit = () => game.launchFromFunction(parseNumber(a.value), parseNumber(b.value), parseNumber(c.value));
    }

    const button = el('button', '', 'Werfen');
    button.type = 'submit';
    form.append(button);
    form.onsubmit = (e) => {
      e.preventDefault();
      const error = submit();
      message.textContent = error ?? '';
      if (!error) (document.activeElement as HTMLElement | null)?.blur();
    };

    const hint =
      game.mode === 'solution'
        ? 'Berechne Abschusswinkel und -geschwindigkeit und trage sie ein. Brüche wie 4/3 sind erlaubt.'
        : `Trage die Funktionsgleichung der Flugbahn ein (ausmultipliziert). Sie muss durch A(${num(game.level.launcher.x)} | ${num(game.level.launcher.y)}) gehen.`;
    this.answer.replaceChildren(el('p', 'hint', hint), form, message);
  }
}
