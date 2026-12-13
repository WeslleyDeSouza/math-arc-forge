import {
  checkStep,
  diagnose,
  keySteps,
  dueSkills,
  recommend,
  recordMistake,
  recordResult,
  skillState,
  type Attempt,
  type MasteryState,
  type SupportLevel,
  type Visual,
} from '@arcforge/learning';
import { num, starsFor, type Game } from './game';
import { GENERATORS, randomLevel } from './generators';
import { ALL_LESSONS as LESSONS } from './lesson-index';
import { PLANNED_SKILLS, type Lesson } from './lessons';
import { PROFILES, inExam, lessonForProfile, profileSkills, type Profile } from './profile';
import { AMMO, CATEGORIES, LEVELS, type LevelDef } from './levels';
import { hasSought, soughtVisible } from './visibility';

/**
 * How much support the player gets. It fades as competence grows:
 *
 *            theory  approach  steps      error analysis   preview
 *   learn    yes     asked     guided     immediately      in phase 4
 *   train    –       –         on demand  immediately      after the throw
 *   exam     –       –         –          at the end       –  (mixed topics, timed)
 *   free     sandbox: drag and watch the curve
 */
type UiMode = SupportLevel | 'free';

const PROFILE_KEY = 'arcforge-profile-v1';

const MODES: { id: UiMode; title: string; text: string; xp: number }[] = [
  { id: 'learn', title: 'Lernen', text: 'Geführt in vier Phasen: verstehen, Ansatz wählen, Schritt für Schritt rechnen, werfen.', xp: 1 },
  { id: 'train', title: 'Trainieren', text: 'Selbst rechnen, Lösung oder Formel eingeben. Tipps bei Bedarf, Fehleranalyse sofort.', xp: 2 },
  { id: 'exam', title: 'Prüfung', text: 'Gemischte Aufgaben ohne Hilfe, ein Versuch, mit Zeitmessung. Auswertung am Schluss.', xp: 3 },
  { id: 'free', title: 'Frei spielen', text: 'Einfach zielen und werfen, mit Live-Vorschau der Kurve. Für Pausen und zum Experimentieren.', xp: 1 },
];
const EXAM_LENGTH = 5;
const PHASES = ['Verstehen', 'Ansatz', 'Rechnen', 'Werfen'];

// ───────────────────────── persistence ─────────────────────────

interface LevelProgress {
  stars: number;
  xp: number;
}
const PROGRESS_KEY = 'arcforge-progress-v1';
const PANEL_KEY = 'arcforge-panel-v1';
/** Where the learning panel sits: one of three slots, or dragged to a free position. */
interface PanelPlace {
  pos: 'left' | 'center' | 'right' | 'free';
  x?: number;
  y?: number;
}
const MASTERY_KEY = 'arcforge-mastery-v1';

function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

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
const button = (className: string, text: string, onClick: () => void): HTMLButtonElement => {
  const node = el('button', className, text);
  node.type = 'button';
  node.onclick = onClick;
  return node;
};
/** "Spiegelung: Einfallswinkel = Ausfallswinkel" → "spiegelung-einfallswinkel-ausfallswinkel" */
const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
/** Up to four decimals, no trailing zeros, Unicode minus: 0.4375, −1.3333 */
const exact = (n: number): string => (n < 0 ? '−' : '') + String(Math.abs(Number(n.toFixed(4))));
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

interface ExamResult {
  title: string;
  solved: boolean;
  seconds: number;
  note: string;
}

/**
 * Everything that is not drawn on the canvas: the menu (support level,
 * categories, exercises, mastery) and the learning panel below the scene.
 */
export class Interface {
  private progress = load<Record<string, LevelProgress>>(PROGRESS_KEY, {});
  private mastery = load<MasteryState>(MASTERY_KEY, {});
  private uiMode: UiMode = 'learn';
  private category = 0;
  private inputKind: 'solution' | 'formula' = 'solution';
  private profile: Profile = load<Profile>(PROFILE_KEY, 'student');
  /** Student profile: which key results were wrong in the last check. */
  private wrongKeys: number[] = [];

  // state of the current exercise
  private phase = 0;
  private stepIndex = 0;
  private stepTries = 0;
  private stepSolved = false;
  private chosen: number | null = null;
  private tips = 0;
  private aided = false;
  /** Trainieren: the learner asked to see the sought targets ("🎯 Ziel zeigen"); counts as help. */
  private targetShown = false;
  private note = '';
  private noteKind = '';
  private lastAttempt: Attempt | null = null;
  private typed: Record<string, string> = {};

  private exam: { levels: LevelDef[]; index: number; results: ExamResult[]; taskStart: number } | null = null;
  private examResults: ExamResult[] | null = null;

  private readonly menu = el('div', 'menu');
  private readonly panel = el('div', 'panel');
  private readonly nav = el('div', 'nav');
  private readonly menuButton = button('', '☰ Menü', () => this.openMenu());
  private readonly backButton = button('', '‹ Zurück', () => this.step(-1));
  private readonly nextButton = button('', 'Weiter ›', () => this.step(1));
  private readonly soughtButton = button('', '👁 Gesucht', () => this.game.toggleSought());
  private panelKey = '';
  private currentLevel: LevelDef | null = null;
  /** Grip and position buttons; kept outside the rebuilt panel content. */
  private readonly panelTools = el('div', 'panel-tools');
  private panelPlace = load<PanelPlace>(PANEL_KEY, { pos: 'center' });

  constructor(private readonly game: Game) {
    this.nav.append(this.menuButton, this.backButton, this.nextButton, this.soughtButton);
    document.body.append(this.menu, this.panel, this.nav);
    this.buildPanelTools();
    this.placePanel();
    window.addEventListener('resize', () => this.placePanel());
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.menu.classList.contains('open')) this.closeMenu();
      else this.openMenu();
    });
    setInterval(() => {
      const timer = this.panel.querySelector('.timer');
      if (timer && this.exam) timer.textContent = `⏱ ${clock((Date.now() - this.exam.taskStart) / 1000)}`;
    }, 500);

    game.onChange = () => {
      // The game moves on by itself (Enter, next random exercise): start that exercise from phase 1.
      if (game.level !== this.currentLevel) {
        this.currentLevel = game.level;
        this.resetExercise();
        this.applyMode();
      }
      this.renderPanel();
    };
    game.onFinished = () => this.openMenu();
    game.onSolved = (level, attempts) => this.onSolved(level, attempts);
    game.onMiss = () => this.onMiss();
    if (!this.restoreFromUrl()) this.openMenu();
  }

  // ───────────────────────── address bar ─────────────────────────
  //
  // The current place is kept in the query string, so a reload (or a
  // bookmark) lands in the same spot:
  //   ?mode=learn&level=scheitelpunktform&phase=2&step=3
  //   ?mode=train&level=zufall-lineare-funktionen
  //   ?mode=train&topic=quadratische-funktionen     (menu open on a category)
  // Exams are not restored: a reload must not be a way to retry a task.

  private restoreFromUrl(): boolean {
    const params = new URLSearchParams(location.search);
    const mode = params.get('mode');
    if (MODES.some((m) => m.id === mode)) this.uiMode = mode as UiMode;
    const topic = CATEGORIES.findIndex((c) => slug(c.title) === params.get('topic'));
    if (topic >= 0) this.category = topic;
    if (params.get('input') === 'formula') this.inputKind = 'formula';
    const profile = params.get('profile');
    if (profile === 'student' || profile === 'expert') this.profile = profile;

    const level = params.get('level');
    if (!level || this.uiMode === 'exam') return false;
    const index = LEVELS.findIndex((l) => slug(l.title) === level);
    const randomTopic = CATEGORIES.find((c) => `zufall-${slug(c.title)}` === level);
    const random = randomTopic ? randomLevel(randomTopic.title) : null;
    if (index < 0 && !random) return false;
    this.startLevel(index >= 0 ? index : random!);

    // Lernen: jump back to the phase and step. Earlier steps count as done.
    const lesson = this.lesson();
    if (this.uiMode === 'learn' && lesson) {
      this.phase = Math.min(3, Math.max(0, Number(params.get('phase')) || 0));
      if (this.phase >= 2) {
        this.chosen = lesson.approach.options.findIndex((o) => o.correct);
        this.stepIndex = Math.min(lesson.steps.length - 1, Math.max(0, (Number(params.get('step')) || 1) - 1));
      } else if (this.phase === 1) {
        this.chosen = null;
      }
      this.applyMode();
      this.panelKey = '';
      this.renderPanel();
    }
    return true;
  }

  private writeUrl(): void {
    const params = new URLSearchParams();
    params.set('mode', this.uiMode);
    params.set('profile', this.profile);
    const game = this.game;
    const inMenu = this.menu.classList.contains('open');
    if (inMenu || this.exam) {
      params.set('topic', slug(CATEGORIES[this.category].title));
    } else {
      params.set('level', game.levelIndex >= 0 ? slug(game.level.title) : `zufall-${slug(game.level.topic)}`);
      if (this.uiMode === 'learn' && this.lesson()) {
        params.set('phase', String(this.phase));
        if (this.phase === 2) params.set('step', String(this.stepIndex + 1));
      } else if (this.uiMode === 'train' && this.inputKind === 'formula') {
        params.set('input', 'formula');
      }
    }
    const query = `?${params}`;
    if (location.search !== query) history.replaceState(null, '', query);
  }

  /** The lesson as written: every step, math and physics. */
  private fullLesson(): Lesson | undefined {
    return this.game.level.lesson ?? LESSONS[this.game.level.title];
  }

  /** The lesson for the current profile (student: math steps and skills only). */
  private lesson(): Lesson | undefined {
    const lesson = this.fullLesson();
    return lesson && lessonForProfile(lesson, this.profile);
  }

  /** Student profile: throw with the launch that the (validated) mathematics implies. */
  private launchExpected(): string | null {
    const lesson = this.fullLesson();
    if (!lesson) return 'Für diese Aufgabe gibt es keine Musterlösung.';
    const { angle, speed } = lesson.expected;
    this.lastAttempt = { angle, speed: speed ?? this.game.level.aim.speed };
    return this.game.launchFromSolution(angle, speed ?? this.game.level.aim.speed);
  }

  // ───────────────────────── starting exercises ─────────────────────────

  private startLevel(level: LevelDef | number): void {
    this.exam = null;
    this.game.exam = null;
    this.resetExercise();
    this.applyMode();
    if (typeof level === 'number') this.game.loadLevel(level);
    else this.game.loadCustom(level);
    this.closeMenu();
  }

  /** Previous / next exercise. */
  private step(direction: 1 | -1): void {
    const game = this.game;
    if (this.exam) return;
    if (direction === 1 && game.level.next) game.loadCustom(game.level.next());
    else if (game.levelIndex >= 0) game.loadLevel(Math.min(LEVELS.length - 1, Math.max(0, game.levelIndex + direction)));
    (document.activeElement as HTMLElement | null)?.blur();
  }

  /** Lernen: one phase (or one calculation step) back. */
  private stepBack(lesson: Lesson): void {
    if (this.phase === 2 && this.stepIndex > 0) {
      this.stepIndex--;
      this.stepSolved = true;
    } else if (this.phase > 0) {
      this.phase--;
      if (this.phase === 2) {
        this.stepIndex = lesson.steps.length - 1;
        this.stepSolved = true;
      }
    }
    this.stepTries = 0;
    this.note = '';
    this.applyMode();
    this.refresh();
  }

  private resetExercise(): void {
    this.phase = 0;
    this.stepIndex = 0;
    this.stepTries = 0;
    this.stepSolved = false;
    this.chosen = null;
    this.tips = 0;
    this.aided = false;
    this.targetShown = false;
    this.note = '';
    this.lastAttempt = null;
    this.typed = {};
    this.wrongKeys = [];
  }

  /** Translates the support level into what the game itself allows. */
  private applyMode(): void {
    const game = this.game;
    game.xpMultiplier = MODES.find((mode) => mode.id === this.uiMode)!.xp;
    if (this.uiMode === 'free') game.setMode('free');
    else if (this.uiMode === 'learn') game.setMode(this.phase === 3 ? 'free' : 'solution');
    else game.setMode(this.profile === 'student' ? 'solution' : this.inputKind);
    // Student, phase "Werfen": the curve shows the launch derived from the solved mathematics.
    const expected = this.fullLesson()?.expected;
    if (this.profile === 'student' && this.uiMode === 'learn' && this.phase === 3 && expected) {
      game.setAim(expected.angle, expected.speed ?? game.level.aim.speed);
    }
    this.applyVisibility();
  }

  /**
   * Given vs. sought: targets whose position is a calculated result are only
   * drawn when the support level allows it (see visibility.ts).
   */
  private applyVisibility(): void {
    const game = this.game;
    // Lernen without a lesson works like Trainieren (practice panel with "🎯 Ziel zeigen").
    const mode = this.uiMode === 'learn' && !this.lesson() ? 'train' : this.uiMode;
    game.revealSought = soughtVisible({ mode, phase: this.phase, revealed: this.targetShown, solved: game.phase === 'solved' });
  }

  private startExam(): void {
    // Mixed topics: in an exam nothing tells you which method to use.
    const random = Object.keys(GENERATORS).map((topic) => ({ ...randomLevel(topic)!, next: undefined }));
    // Student profile: only curriculum – transfer exercises (e.g. reflection at a wall) stay out.
    const curriculum = (level: LevelDef) => inExam(level.lesson ?? LESSONS[level.title], this.profile);
    const pool = [...LEVELS, ...random].filter(curriculum).sort(() => Math.random() - 0.5);
    this.exam = { levels: pool.slice(0, EXAM_LENGTH), index: -1, results: [], taskStart: Date.now() };
    this.examResults = null;
    this.uiMode = 'exam';
    this.closeMenu();
    this.nextExamTask();
  }

  private nextExamTask(): void {
    const exam = this.exam;
    if (!exam) return;
    exam.index++;
    if (exam.index >= exam.levels.length) {
      this.examResults = exam.results;
      this.exam = null;
      this.game.exam = null;
      this.openMenu();
      return;
    }
    exam.taskStart = Date.now();
    this.resetExercise();
    this.game.exam = `PRÜFUNG  ·  AUFGABE ${exam.index + 1} / ${exam.levels.length}`;
    this.applyMode();
    this.game.loadCustom(exam.levels[exam.index]);
  }

  // ───────────────────────── results ─────────────────────────

  private onSolved(level: LevelDef, attempts: number): void {
    const stars = starsFor(attempts);
    const xp = stars * 10 * this.game.xpMultiplier;
    const best = this.progress[level.title] ?? { stars: 0, xp: 0 };
    this.progress[level.title] = { stars: Math.max(best.stars, stars), xp: Math.max(best.xp, xp) };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(this.progress));

    // Only what was solved alone is evidence of mastery.
    const helped = this.aided || this.tips > 0 || this.game.helpUsed;
    const unaided = (this.uiMode === 'train' || this.uiMode === 'exam') && !helped;
    const score = unaided ? (attempts <= 1 ? 1 : attempts <= 3 ? 0.6 : 0.35) : this.uiMode === 'train' ? 0.45 : 0.25;
    this.updateMastery(recordResult(this.mastery, { skills: this.lesson()?.skills ?? [], score, unaided, now: Date.now() }));

    if (this.exam) {
      this.exam.results.push({ title: level.title, solved: true, seconds: (Date.now() - this.exam.taskStart) / 1000, note: '' });
      setTimeout(() => this.nextExamTask(), 1400);
    }
  }

  private onMiss(): void {
    const lesson = this.lesson();
    if (!lesson || !this.lastAttempt) return;
    const diagnosis = diagnose(lesson.expected, this.lastAttempt);
    this.lastAttempt = null;
    if (this.game.level.wind && diagnosis.kind === 'precision') return this.onUnluckyMiss(lesson);
    let state = recordMistake(this.mastery, lesson.skills, diagnosis.kind);

    if (this.exam) {
      // One attempt only; the analysis is shown in the evaluation at the end.
      state = recordResult(state, { skills: lesson.skills, score: 0, unaided: true, now: Date.now() });
      this.exam.results.push({
        title: this.game.level.title,
        solved: false,
        seconds: (Date.now() - this.exam.taskStart) / 1000,
        note: diagnosis.message,
      });
      this.updateMastery(state);
      this.nextExamTask();
      return;
    }
    this.updateMastery(state);
    this.note = diagnosis.message;
    this.noteKind =
      { approach: 'Falscher Ansatz', calculation: 'Rechenfehler', application: 'Knapp daneben', precision: 'Rundung' }[diagnosis.kind];
  }

  /**
   * With random wind even the correct launch misses sometimes – with the
   * probability 1 − P. That is chance, not a mistake: nothing is recorded
   * against the skills, and in an exam the right values count as solved.
   */
  private onUnluckyMiss(lesson: Lesson): void {
    if (this.exam) {
      this.updateMastery(recordResult(this.mastery, { skills: lesson.skills, score: 1, unaided: true, now: Date.now() }));
      this.exam.results.push({
        title: this.game.level.title,
        solved: true,
        seconds: (Date.now() - this.exam.taskStart) / 1000,
        note: 'Werte richtig – der Wind hat den Wurf aus der Zone getragen.',
      });
      this.nextExamTask();
      return;
    }
    this.note = 'Deine Werte stimmen – diesmal hat der Wind den Wurf verweht. Das passiert mit der Gegenwahrscheinlichkeit 1 − P. Wirf nochmals oder simuliere 100 Würfe.';
    this.noteKind = 'Pech mit dem Wind';
  }

  private updateMastery(state: MasteryState): void {
    this.mastery = state;
    localStorage.setItem(MASTERY_KEY, JSON.stringify(state));
  }

  // ───────────────────────── menu ─────────────────────────

  private openMenu(): void {
    this.game.paused = true;
    this.menu.classList.add('open');
    this.renderMenu();
    this.renderPanel();
  }

  private closeMenu(): void {
    this.game.paused = false;
    this.menu.classList.remove('open');
    this.renderPanel();
  }

  private renderMenu(): void {
    this.writeUrl();
    const card = el('div', 'menu-card');
    const head = el('header');
    const brand = el('div');
    brand.append(
      el('h1', '', 'ArcForge'),
      el('p', 'tagline', 'Understand the theory. Apply the mathematics. Experience the result. Master the concept.'),
    );
    const totalXp = Object.values(this.progress).reduce((sum, p) => sum + p.xp, 0);
    const stars = Object.values(this.progress).reduce((sum, p) => sum + p.stars, 0);
    head.append(brand, el('div', 'xp', `★ ${stars}   ·   ${totalXp} XP`));
    card.append(head);

    if (this.examResults) card.append(this.renderExamResults(this.examResults));

    const profiles = el('div', 'profiles');
    for (const profile of PROFILES) {
      const node = button(this.profile === profile.id ? 'profile active' : 'profile', '', () => {
        this.profile = profile.id;
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profile.id));
        this.renderMenu();
      });
      node.append(el('strong', '', profile.title), el('span', '', profile.text));
      profiles.append(node);
    }
    card.append(el('h3', '', 'Was willst du rechnen?'), profiles);

    const modes = el('div', 'modes');
    for (const mode of MODES) {
      const node = button(this.uiMode === mode.id ? 'mode active' : 'mode', '', () => {
        this.uiMode = mode.id;
        this.renderMenu();
      });
      node.append(el('strong', '', mode.title), el('small', '', `×${mode.xp} XP`), el('span', '', mode.text));
      modes.append(node);
    }
    card.append(el('h3', '', 'Wie viel Unterstützung?'), modes);

    const body = el('div', 'menu-body');
    body.append(this.renderCategories(), this.renderLevels(), this.renderMastery());
    card.append(el('h3', '', 'Aufgaben & Kompetenzen'), body);
    this.menu.replaceChildren(card);
  }

  private renderCategories(): HTMLElement {
    const list = el('div', 'categories');
    CATEGORIES.forEach((category, i) => {
      const levels = LEVELS.filter((level) => level.topic === category.title);
      const stars = levels.reduce((sum, level) => sum + (this.progress[level.title]?.stars ?? 0), 0);
      const node = button(`category${i === this.category ? ' active' : ''}${levels.length ? '' : ' locked'}`, '', () => {
        this.category = i;
        this.renderMenu();
      });
      const info = el('div');
      info.append(el('strong', '', category.title), el('span', '', category.subtitle));
      node.append(el('b', '', String(i + 1)), info, el('em', '', levels.length ? `★ ${stars}/${levels.length * 3}` : 'bald'));
      list.append(node);
    });
    return list;
  }

  private renderLevels(): HTMLElement {
    const board = el('div', 'levels');
    if (this.uiMode === 'exam') {
      board.append(
        el('h2', '', 'Prüfung'),
        el('p', 'empty', `${EXAM_LENGTH} Aufgaben, quer durch alle Themen gemischt – du musst den Ansatz selbst erkennen. Ein Versuch pro Aufgabe, keine Tipps, die Zeit läuft.`),
        button('start-exam', 'Prüfung starten', () => this.startExam()),
      );
      return board;
    }
    const category = CATEGORIES[this.category];
    board.append(el('h2', '', `${this.category + 1} · ${category.title}`));
    const inCategory = LEVELS.map((level, index) => ({ level, index })).filter(({ level }) => level.topic === category.title);
    if (inCategory.length === 0) {
      board.append(el('p', 'empty', `In Entwicklung: ${category.subtitle}. Diese Kategorie folgt in einer späteren Phase.`));
    }
    for (const { level, index } of inCategory) {
      const node = button('level', '', () => this.startLevel(index));
      const info = el('div');
      const ammo = level.ammo.map((kind) => AMMO[kind].name).join(' · ');
      info.append(el('strong', '', level.title), el('span', '', level.source ? `${ammo}  ·  📘 ${level.source}` : ammo));
      const stars = this.progress[level.title]?.stars ?? 0;
      node.append(el('b', '', `Aufgabe ${index + 1}`), info, el('em', '', '★'.repeat(stars) + '☆'.repeat(3 - stars)));
      board.append(node);
    }
    if (GENERATORS[category.title]) {
      const node = button('level random', '', () => this.startLevel(randomLevel(category.title)!));
      const info = el('div');
      info.append(el('strong', '', 'Zufallsaufgabe'), el('span', '', 'Gleicher Aufgabentyp, jedes Mal neue Zahlen'));
      node.append(el('b', '', '🎲'), info, el('em', '', '∞'));
      board.append(node);
    }
    return board;
  }

  private renderMastery(): HTMLElement {
    const box = el('div', 'mastery');
    box.append(el('h2', '', 'Mathematical Mastery'));
    const now = Date.now();
    const due = dueSkills(this.mastery, now);
    for (const skill of profileSkills(this.profile)) {
      const value = Math.round(skillState(this.mastery, skill).mastery * 100);
      const row = el('div', 'skill');
      const bar = el('div', 'bar');
      const fill = el('i');
      fill.style.width = `${value}%`;
      bar.append(fill);
      row.append(el('span', '', due.includes(skill) ? `${skill}  🔁` : skill), el('b', '', `${value}%`), bar);
      box.append(row);
    }
    for (const skill of PLANNED_SKILLS) {
      const row = el('div', 'skill planned');
      row.append(el('span', '', skill), el('b', '', 'bald'));
      box.append(row);
    }

    const advice = recommend(this.mastery, profileSkills(this.profile), now);
    const mode = MODES.find((m) => m.id === advice.level)!;
    const target = this.levelFor(advice.skill);
    const next = el('div', 'advice');
    next.append(el('small', '', 'Empfohlene nächste Lerneinheit'), el('strong', '', advice.skill), el('span', '', `${advice.reason} → ${mode.title}`));
    if (advice.level === 'exam') {
      next.append(button('', 'Prüfung starten', () => this.startExam()));
    } else if (target >= 0) {
      next.append(
        button('', `${LEVELS[target].title} öffnen`, () => {
          this.uiMode = advice.level;
          this.startLevel(target);
        }),
      );
    }
    box.append(next, el('p', 'legend', 'Der Wert steigt nur, wenn du Aufgaben ohne Hilfe löst. 🔁 = Wiederholung fällig.'));
    return box;
  }

  /** An exercise that trains the skill, preferring one that is not perfected yet. */
  private levelFor(skill: string): number {
    const matches = LEVELS.map((level, index) => ({ level, index })).filter(({ level }) =>
      (LESSONS[level.title]?.skills as string[] | undefined)?.includes(skill),
    );
    const open = matches.find(({ level }) => (this.progress[level.title]?.stars ?? 0) < 3);
    return (open ?? matches[0])?.index ?? -1;
  }

  private renderExamResults(results: ExamResult[]): HTMLElement {
    const box = el('div', 'exam-results');
    const solved = results.filter((r) => r.solved).length;
    const total = results.reduce((sum, r) => sum + r.seconds, 0);
    box.append(el('h2', '', `Prüfung: ${solved} / ${results.length} gelöst  ·  ⏱ ${clock(total)}`));
    for (const r of results) {
      const row = el('div', r.solved ? 'result ok' : 'result fail');
      row.append(el('b', '', r.solved ? '✓' : '✗'), el('strong', '', r.title), el('em', '', clock(r.seconds)));
      if (r.note) row.append(el('span', '', r.note));
      box.append(row);
    }
    box.append(button('', 'Schliessen', () => {
      this.examResults = null;
      this.renderMenu();
    }));
    return box;
  }

  // ───────────────────────── learning panel ─────────────────────────

  private renderPanel(): void {
    const game = this.game;
    this.writeUrl();
    this.applyVisibility();
    game.lessonVisuals = this.solvedVisuals();
    const visible = !game.paused && this.uiMode !== 'free' && game.phase !== 'solved';
    this.panel.classList.toggle('open', visible);
    this.nav.style.display = game.paused ? 'none' : '';
    this.soughtButton.classList.toggle('active', game.showSought);
    // No skipping in an exam; random exercises have a successor but no predecessor.
    this.backButton.style.display = this.exam || game.levelIndex <= 0 ? 'none' : '';
    const hasNext = game.level.next !== undefined || (game.levelIndex >= 0 && game.levelIndex < LEVELS.length - 1);
    this.nextButton.style.display = this.exam || !hasNext ? 'none' : '';
    if (!visible) {
      this.panelKey = '';
      return;
    }
    this.panel.classList.toggle('waiting', game.phase !== 'aiming');
    // Rebuild only when something visible changed, so the focus stays in the input while typing.
    const key = JSON.stringify([
      this.uiMode, game.level.title, game.levelIndex, this.exam?.index, this.phase, this.stepIndex, this.stepTries,
      this.stepSolved, this.chosen, this.tips, this.inputKind, this.note, game.effectiveGravity === 0, this.profile, this.wrongKeys,
      this.targetShown,
    ]);
    if (key === this.panelKey) return;
    this.panelKey = key;

    const lesson = this.lesson();
    if (this.uiMode === 'learn' && lesson) this.panel.replaceChildren(this.panelTools, ...this.renderLesson(lesson));
    else this.panel.replaceChildren(this.panelTools, ...this.renderPractice(lesson));
    this.panel.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus();
  }

  private refresh(): void {
    this.renderPanel();
  }

  // ── Lernen: four phases ──

  private renderLesson(lesson: Lesson): HTMLElement[] {
    const chips = el('div', 'chips');
    PHASES.forEach((name, i) => chips.append(el('span', i === this.phase ? 'active' : i < this.phase ? 'done' : '', `${i + 1} ${name}`)));
    const body = el('div', 'lesson');
    const next = (label = 'Weiter') =>
      button('primary', label, () => {
        this.phase++;
        this.note = '';
        this.applyMode();
        this.refresh();
      });

    if (this.phase === 0) {
      const columns = el('div', 'columns');
      for (const [title, items] of [['Gegeben', lesson.given], ['Gesucht', lesson.sought]] as const) {
        const column = el('div');
        column.append(el('h4', '', title));
        const list = el('ul');
        for (const item of items) list.append(el('li', '', item));
        column.append(list);
        columns.append(column);
      }
      body.append(columns, next('Verstanden – weiter zum Ansatz'));
    } else if (this.phase === 1) {
      body.append(el('p', 'question', lesson.approach.question));
      const options = el('div', 'options');
      lesson.approach.options.forEach((option, i) => {
        const state = this.chosen === i ? (option.correct ? ' right' : ' wrong') : '';
        options.append(
          button(`option${state}`, option.text, () => {
            if (!option.correct && this.chosen !== i) {
              this.aided = true;
              this.updateMastery(recordMistake(this.mastery, lesson.skills, 'approach'));
            }
            this.chosen = i;
            this.refresh();
          }),
        );
      });
      body.append(options);
      const chosen = this.chosen === null ? null : lesson.approach.options[this.chosen];
      if (chosen) body.append(el('p', chosen.correct ? 'feedback right' : 'feedback wrong', chosen.feedback));
      if (chosen?.correct) body.append(el('p', 'theory', `Warum funktioniert das? ${lesson.theory}`), next('Weiter zum Rechnen'));
    } else if (this.phase === 2) {
      body.append(...this.renderStep(lesson, next));
    } else {
      body.append(
        el(
          'p',
          'question',
          this.profile === 'student'
            ? 'Deine Mathematik stimmt. ArcForge hat daraus den Wurf berechnet – die Kurve in der Szene zeigt ihn. Wirf und sieh dir das Ergebnis an.'
            : 'Jetzt werfen: Trage dein Ergebnis ein – die Kurve in der Szene folgt deiner Eingabe sofort. Probier ruhig andere Werte aus und beobachte, was mit der Kurve passiert.',
        ),
      );
      if (this.game.canSimulate) {
        body.append(
          el(
            'p',
            'theory',
            'Der Wind ist zufällig: Auch mit dem richtigen v₀ landest du nur mit der berechneten Wahrscheinlichkeit P in der Zone. ' +
              '«100 Würfe simulieren» wirft viele Male ohne Animation – vergleiche die Trefferquote mit P. Je mehr Würfe, desto näher kommt sie P (Gesetz der grossen Zahlen).',
          ),
        );
      }
      body.append(this.profile === 'student' ? this.renderAutoThrow() : this.renderAnswerForm('solution'));
      if (this.note) body.append(this.renderNote());
    }
    if (this.phase > 0) body.append(button('back', '‹ Zurück', () => this.stepBack(lesson)));
    return [chips, body];
  }

  private renderStep(lesson: Lesson, next: (label?: string) => HTMLButtonElement): HTMLElement[] {
    const step = lesson.steps[this.stepIndex];
    const nodes: HTMLElement[] = [el('p', 'progress', `Schritt ${this.stepIndex + 1} von ${lesson.steps.length}`)];
    const soFar = this.renderSolvedSoFar(lesson);
    if (soFar) nodes.push(soFar);
    nodes.push(...this.renderStepContext(step));
    const advance = () => {
      this.stepSolved = false;
      this.stepTries = 0;
      this.tips = 0;
      this.note = '';
      this.stepIndex++;
      this.refresh();
    };

    if (this.stepSolved) {
      nodes.push(el('p', 'feedback right', `✓ ${step.solution}`));
      const last = this.stepIndex === lesson.steps.length - 1;
      nodes.push(last ? next('Alle Schritte gelöst – jetzt werfen') : button('primary', 'Nächster Schritt', advance));
      return nodes;
    }

    const form = el('form');
    const input = el('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    form.append(el('label', 'fx', step.prompt), input, Object.assign(el('button', 'primary', 'Prüfen'), { type: 'submit' }));
    form.append(
      button('', 'Tipp', () => {
        this.tips = Math.max(this.tips, 1);
        this.aided = true;
        this.refresh();
      }),
    );
    form.onsubmit = (e) => {
      e.preventDefault();
      if (checkStep(step, parseNumber(input.value))) {
        this.stepSolved = true;
      } else {
        // A wrong intermediate result pins the mistake down to this step of the working.
        if (this.stepTries === 0) this.updateMastery(recordMistake(this.mastery, lesson.skills, 'calculation'));
        this.stepTries++;
        this.aided = true;
      }
      this.refresh();
    };
    nodes.push(form);
    if (this.stepTries > 0) nodes.push(el('p', 'feedback wrong', 'Noch nicht richtig. Prüfe Vorzeichen und Reihenfolge – oder hol dir einen Tipp.'));
    if (this.tips > 0) nodes.push(el('p', 'theory', `Tipp: ${step.hint}`));
    if (this.stepTries >= 2) {
      nodes.push(
        button('', 'Lösung dieses Schritts zeigen', () => {
          this.stepSolved = true;
          this.refresh();
        }),
      );
    }
    return nodes;
  }

  // ── panel position: links / Mitte / rechts, or dragged by the grip ──

  private buildPanelTools(): void {
    const grip = el('span', 'grip', '⠿ verschieben');
    grip.title = 'Panel mit der Maus verschieben';
    grip.onpointerdown = (e) => {
      e.preventDefault();
      const box = this.panel.getBoundingClientRect();
      const dx = e.clientX - box.left;
      const dy = e.clientY - box.top;
      grip.setPointerCapture(e.pointerId);
      grip.onpointermove = (move) => {
        this.panelPlace = { pos: 'free', x: move.clientX - dx, y: move.clientY - dy };
        this.placePanel();
      };
      grip.onpointerup = () => {
        grip.onpointermove = null;
        grip.onpointerup = null;
        localStorage.setItem(PANEL_KEY, JSON.stringify(this.panelPlace));
      };
    };
    this.panelTools.append(grip);
    for (const [pos, icon, title] of [['left', '◧', 'links'], ['center', '▣', 'Mitte'], ['right', '◨', 'rechts']] as const) {
      const node = button('', icon, () => {
        this.panelPlace = { pos };
        localStorage.setItem(PANEL_KEY, JSON.stringify(this.panelPlace));
        this.placePanel();
      });
      node.title = `Panel ${title}`;
      node.dataset.pos = pos;
      this.panelTools.append(node);
    }
  }

  private placePanel(): void {
    const panel = this.panel;
    const place = this.panelPlace;
    for (const pos of ['left', 'center', 'right', 'free']) panel.classList.toggle(`pos-${pos}`, place.pos === pos);
    this.panelTools.querySelectorAll<HTMLElement>('button').forEach((node) => node.classList.toggle('active', node.dataset.pos === place.pos));
    if (place.pos === 'free') {
      // keep at least the grip on screen
      const x = Math.min(Math.max(place.x ?? 0, -panel.offsetWidth + 160), window.innerWidth - 160);
      const y = Math.min(Math.max(place.y ?? 0, 0), window.innerHeight - 40);
      panel.style.left = `${x}px`;
      panel.style.top = `${y}px`;
    } else {
      panel.style.left = '';
      panel.style.top = '';
    }
  }

  /** Pictures of the steps solved so far (Lernen, from phase 3 on). */
  private solvedVisuals(): Visual[] {
    const lesson = this.lesson();
    if (this.uiMode !== 'learn' || !lesson || this.phase < 2) return [];
    const solved = this.phase > 2 ? lesson.steps.length : this.stepIndex + (this.stepSolved ? 1 : 0);
    return lesson.steps.slice(0, solved).flatMap((step) => (step.visual ? [step.visual] : []));
  }

  /** The results so far, as a compact list above the current step. */
  private renderSolvedSoFar(lesson: Lesson): HTMLElement | null {
    const solved = lesson.steps.slice(0, this.stepIndex);
    if (solved.length === 0) return null;
    const list = el('div', 'so-far');
    list.append(el('small', '', 'Bisher berechnet'));
    for (const step of solved) {
      // "Steigung der Geraden durch A und S: m =" → "m",  "Δy = y_B − y_A =" → "Δy"
      const name = step.prompt.replace(/\s*=\s*$/, '').split(':').pop()!.split('=')[0];
      // Full precision: rounded intermediate results make the next step fail its tolerance.
      list.append(el('span', '', `${name.trim()} = ${exact(step.answer)}`));
    }
    return list;
  }

  /** Why the step is needed, which rule is used and with which values. */
  private renderStepContext(step: Lesson['steps'][number]): HTMLElement[] {
    const nodes: HTMLElement[] = [];
    if (step.why) nodes.push(el('p', 'why', step.why));
    if (step.formula) nodes.push(el('p', 'formula', step.formula));
    if (step.values) {
      const table = el('table', 'values');
      const head = el('tr');
      for (const cell of step.values.head) head.append(el('th', '', cell));
      table.append(head);
      for (const row of step.values.rows) {
        const tr = el('tr');
        for (const cell of row) tr.append(el('td', '', cell));
        table.append(tr);
      }
      nodes.push(table);
    }
    return nodes;
  }

  // ── Trainieren and Prüfung ──

  private renderPractice(lesson: Lesson | undefined): HTMLElement[] {
    const nodes: HTMLElement[] = [];
    const bar = el('div', 'chips');
    const student = this.profile === 'student' && lesson !== undefined;
    if (student) bar.append(el('span', 'active', '🎓 Gesucht sind nur die mathematischen Ergebnisse'));
    for (const kind of student ? [] : (['solution', 'formula'] as const)) {
      bar.append(
        button(this.inputKind === kind ? 'active' : '', kind === 'solution' ? 'α und v₀ eingeben' : 'Formel f(x) eingeben', () => {
          this.inputKind = kind;
          this.applyMode();
          this.refresh();
        }),
      );
    }
    if (this.exam) {
      bar.append(el('span', 'timer', '⏱ 0:00'), el('span', '', 'Ein Versuch – ohne Hilfe'));
    } else if (lesson && this.tips < lesson.steps.length) {
      bar.append(
        button('', this.tips === 0 ? 'Tipp' : 'Noch ein Tipp', () => {
          this.tips++;
          this.refresh();
        }),
      );
    }
    // The targets of this exercise sit where the result puts them: hidden until asked for (counts as help).
    if (!this.exam && hasSought(this.game.level)) {
      if (this.targetShown) {
        bar.append(el('span', 'done', '🎯 Ziel sichtbar (Hilfe)'));
      } else {
        const show = button('', '🎯 Ziel zeigen', () => {
          this.targetShown = true;
          this.aided = true;
          this.refresh();
        });
        show.title = 'Zeigt die gesuchten Ziele in der Szene. Zählt als Hilfe.';
        bar.append(show);
      }
    }
    nodes.push(bar, student ? this.renderKeyForm(lesson) : this.renderAnswerForm(this.inputKind));

    if (!this.exam && lesson) {
      // Hints follow the working: each one reveals the idea of the next step, never a number.
      lesson.steps.slice(0, this.tips).forEach((step, i) => nodes.push(el('p', 'theory', `Tipp ${i + 1}: ${step.prompt.replace(/=\s*$/, '')} — ${step.hint}`)));
      if (this.note) nodes.push(this.renderNote());
    }
    return nodes;
  }

  // ── Student profile ──

  /**
   * Trainieren / Prüfung in the student profile: the key results of the
   * exercise. If all are right, the throw follows automatically from them;
   * the derived α and v₀ are shown, but they are not what was asked.
   */
  private renderKeyForm(lesson: Lesson): HTMLElement {
    const wrapper = el('div');
    const form = el('form', 'key-form');
    const message = el('p', 'message');
    const keys = keySteps(lesson);
    const inputs = keys.map((step, i) => {
      const row = el('label', this.wrongKeys.includes(i) ? 'key wrong' : 'key');
      const input = el('input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.value = this.typed[`key${i}`] ?? '';
      input.oninput = () => (this.typed[`key${i}`] = input.value);
      row.append(el('span', '', step.prompt), input);
      form.append(row);
      return input;
    });
    form.append(Object.assign(el('button', 'primary', 'Prüfen und werfen'), { type: 'submit' }));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (this.game.phase !== 'aiming') return;
      const wrong = keys.flatMap((step, i) => (checkStep(step, parseNumber(inputs[i].value)) ? [] : [i]));
      this.wrongKeys = wrong;
      if (wrong.length === 0) {
        this.note = '';
        message.textContent = this.launchExpected() ?? '';
        (document.activeElement as HTMLElement | null)?.blur();
        this.refresh();
        return;
      }
      this.onWrongKeys(lesson, wrong.map((i) => keys[i]));
    };
    const auto = this.autoValues();
    wrapper.append(form, message);
    // Only names, no numbers: the derived α would give the slope – and with it the answer – away.
    if (auto) wrapper.append(el('p', 'hint', 'Winkel α und Geschwindigkeit v₀ rechnet ArcForge automatisch aus deinen Ergebnissen – du musst sie nicht bestimmen.'));
    return wrapper;
  }

  /** Wrong key results: no throw – the attempt counts, the mistake is recorded. */
  private onWrongKeys(lesson: Lesson, wrong: Lesson['steps']): void {
    const names = wrong.map((step) => step.prompt.replace(/\s*=\s*$/, '')).join(', ');
    this.game.attempts++;
    let state = recordMistake(this.mastery, lesson.skills, 'calculation');
    if (this.exam) {
      state = recordResult(state, { skills: lesson.skills, score: 0, unaided: true, now: Date.now() });
      this.exam.results.push({
        title: this.game.level.title,
        solved: false,
        seconds: (Date.now() - this.exam.taskStart) / 1000,
        note: `Falsch: ${names}`,
      });
      this.updateMastery(state);
      this.nextExamTask();
      return;
    }
    this.updateMastery(state);
    this.note = `Noch nicht richtig: ${names}. Prüfe deinen Rechenweg – oder hol dir einen Tipp.`;
    this.noteKind = 'Rechenfehler';
    this.refresh();
  }

  /** The physics ArcForge derives in the student profile, e.g. "α = arctan … ≈ 54.46°, v₀ ≈ 14.4". */
  private autoValues(): string {
    const full = this.fullLesson();
    if (!full) return '';
    const physics = full.steps.filter((step) => step.kind === 'physics');
    return physics.map((step) => `${step.prompt.replace(/\s*=\s*$/, '').split(':').pop()!.split('=')[0].trim()} ≈ ${exact(step.answer)}`).join(',  ');
  }

  /** Lernen, phase "Werfen", student profile: the throw is derived, the learner just releases it. */
  private renderAutoThrow(): HTMLElement {
    const wrapper = el('div');
    const auto = this.autoValues();
    if (auto) wrapper.append(el('p', 'so-far', `⚙ Automatisch berechnet: ${auto}`));
    const message = el('p', 'message');
    wrapper.append(
      button('primary', 'Werfen', () => {
        message.textContent = this.launchExpected() ?? '';
      }),
    );
    // Chance levels: the same comparison of hit rate and probability as in the expert form.
    const simulated = el('p', 'simulated');
    const expected = this.fullLesson()?.expected;
    if (this.game.canSimulate && expected) {
      wrapper.append(
        button('', '🎲 100 Würfe simulieren', () => {
          const error = this.game.simulateThrows(expected.angle, expected.speed ?? this.game.level.aim.speed, 100);
          message.textContent = error ?? '';
          const result = this.game.simulationResult;
          simulated.textContent =
            !error && result
              ? `${result.n} simulierte Würfe: ${result.hits} in der Zone = ${(100 * result.rate).toFixed(1)} %  ·  berechnet: P = ${(100 * result.probability).toFixed(1)} %`
              : '';
        }),
      );
    }
    wrapper.append(message, simulated);
    return wrapper;
  }

  private renderNote(): HTMLElement {
    const note = el('p', 'feedback wrong');
    note.append(el('b', '', `Ziel verfehlt · ${this.noteKind}: `), this.note);
    return note;
  }

  private renderAnswerForm(kind: 'solution' | 'formula'): HTMLElement {
    const game = this.game;
    const wrapper = el('div');
    const form = el('form');
    const message = el('p', 'message');
    const field = (id: string, label: string, placeholder: string, locked?: string): HTMLInputElement => {
      const input = el('input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.placeholder = placeholder;
      input.autocomplete = 'off';
      input.value = this.typed[id] ?? '';
      input.oninput = () => {
        this.typed[id] = input.value;
        liveAim();
      };
      if (locked !== undefined) {
        input.value = locked;
        input.disabled = true;
      }
      if (label) form.append(el('label', '', label));
      form.append(input);
      return input;
    };

    let read: () => Attempt;
    // With the preview on (Lernen phase 4, Frei spielen) the curve follows the typed values.
    const liveAim = () => {
      if (kind !== 'solution' || game.mode !== 'free') return;
      const attempt = read();
      game.setAim(attempt.angle ?? NaN, Number.isFinite(attempt.speed) ? attempt.speed : undefined);
    };
    let launch: (attempt: Attempt) => string | null;
    let preview: (attempt: Attempt) => string | null;
    if (kind === 'solution') {
      const lock = game.level.lockAngle;
      const angle = field('angle', 'α =', 'Winkel', lock === undefined ? undefined : String(lock));
      form.append(el('label', '', '°'));
      const speedFree = game.effectiveGravity === 0;
      const fixedSpeed = game.level.lockSpeed;
      const speed = field('speed', 'v₀ =', speedFree ? 'beliebig' : 'Geschwindigkeit', fixedSpeed === undefined ? undefined : String(fixedSpeed));
      read = () => ({
        angle: lock ?? parseNumber(angle.value),
        speed: fixedSpeed ?? (speedFree && speed.value.trim() === '' ? game.level.aim.speed : parseNumber(speed.value)),
      });
      launch = (attempt) => game.launchFromSolution(attempt.angle!, attempt.speed!);
      preview = (attempt) => game.previewFromSolution(attempt.angle!, attempt.speed!);
    } else if (game.effectiveGravity === 0) {
      form.append(el('label', 'fx', 'f(x) ='));
      const m = field('m', '', 'm');
      const b = field('b', '· x +', 'b');
      read = () => ({ f: [0, parseNumber(m.value), parseNumber(b.value)] });
      launch = (attempt) => game.launchFromFunction(...attempt.f!);
      preview = (attempt) => game.previewFromFunction(...attempt.f!);
    } else {
      form.append(el('label', 'fx', 'f(x) ='));
      const a = field('a', '', 'a');
      const b = field('b2', '· x² +', 'b');
      const c = field('c', '· x +', 'c');
      read = () => ({ f: [parseNumber(a.value), parseNumber(b.value), parseNumber(c.value)] });
      launch = (attempt) => game.launchFromFunction(...attempt.f!);
      preview = (attempt) => game.previewFromFunction(...attempt.f!);
    }

    form.append(Object.assign(el('button', 'primary', 'Werfen'), { type: 'submit' }));
    // Trial run without a throw. It is help: a solve after it does not count as unaided.
    if (!this.exam && game.mode !== 'free') {
      form.append(
        button('', '👁 Vorschau', () => {
          const error = preview(read());
          message.textContent = error ?? '';
          if (!error) this.aided = true;
        }),
      );
    }
    const simulated = el('p', 'simulated');
    // Chance levels: many throws at once, compared with the computed probability. Counts as help, like the preview.
    if (kind === 'solution' && game.canSimulate && !this.exam) {
      form.append(
        button('', '🎲 100 Würfe simulieren', () => {
          let attempt = read();
          if (game.mode === 'free' && !(Number.isFinite(attempt.angle) && Number.isFinite(attempt.speed))) attempt = game.aim;
          const error = game.simulateThrows(attempt.angle!, attempt.speed!, 100);
          message.textContent = error ?? '';
          if (error) return;
          this.aided = true;
          const result = game.simulationResult;
          simulated.textContent = result
            ? `${result.n} simulierte Würfe: ${result.hits} in der Zone = ${(100 * result.rate).toFixed(1)} %  ·  berechnet: P = ${(100 * result.probability).toFixed(1)} %`
            : '';
        }),
      );
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const attempt = read();
      const error = launch(attempt);
      message.textContent = error ?? '';
      if (error) return;
      this.lastAttempt = attempt;
      this.note = '';
      (document.activeElement as HTMLElement | null)?.blur();
    };
    const hint =
      kind === 'solution'
        ? game.mode === 'free'
          ? 'Brüche wie 4/3 und Kommas sind erlaubt. Die Kurve folgt deiner Eingabe sofort.'
          : 'Brüche wie 4/3 und Kommas sind erlaubt. Vorschau zeigt, wo deine Werte landen – zählt aber als Hilfe.'
        : `Ausmultiplizierte Funktionsgleichung der Flugbahn. Sie muss durch A(${num(game.level.launcher.x)} | ${num(game.level.launcher.y)}) gehen.`;
    wrapper.append(form, message, simulated, el('p', 'hint', hint));
    return wrapper;
  }
}
