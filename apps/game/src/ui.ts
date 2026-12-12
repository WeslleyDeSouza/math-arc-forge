import {
  checkStep,
  diagnose,
  dueSkills,
  recommend,
  recordMistake,
  recordResult,
  skillState,
  type Attempt,
  type MasteryState,
  type SupportLevel,
} from '@arcforge/learning';
import { num, starsFor, type Game } from './game';
import { GENERATORS, randomLevel } from './generators';
import { LESSONS, PLANNED_SKILLS, SKILLS, type Lesson } from './lessons';
import { AMMO, CATEGORIES, LEVELS, type LevelDef } from './levels';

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

  // state of the current exercise
  private phase = 0;
  private stepIndex = 0;
  private stepTries = 0;
  private stepSolved = false;
  private chosen: number | null = null;
  private tips = 0;
  private aided = false;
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

  constructor(private readonly game: Game) {
    this.nav.append(this.menuButton, this.backButton, this.nextButton, this.soughtButton);
    document.body.append(this.menu, this.panel, this.nav);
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
    this.openMenu();
  }

  private lesson(): Lesson | undefined {
    return this.game.level.lesson ?? LESSONS[this.game.level.title];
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
    this.note = '';
    this.lastAttempt = null;
    this.typed = {};
  }

  /** Translates the support level into what the game itself allows. */
  private applyMode(): void {
    const game = this.game;
    game.xpMultiplier = MODES.find((mode) => mode.id === this.uiMode)!.xp;
    if (this.uiMode === 'free') game.setMode('free');
    else if (this.uiMode === 'learn') game.setMode(this.phase === 3 ? 'free' : 'solution');
    else game.setMode(this.inputKind);
  }

  private startExam(): void {
    // Mixed topics: in an exam nothing tells you which method to use.
    const random = Object.keys(GENERATORS).map((topic) => ({ ...randomLevel(topic)!, next: undefined }));
    const pool = [...LEVELS, ...random].sort(() => Math.random() - 0.5);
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
    for (const skill of SKILLS) {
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

    const advice = recommend(this.mastery, SKILLS, now);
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
      this.stepSolved, this.chosen, this.tips, this.inputKind, this.note, game.effectiveGravity === 0,
    ]);
    if (key === this.panelKey) return;
    this.panelKey = key;

    const lesson = this.lesson();
    if (this.uiMode === 'learn' && lesson) this.panel.replaceChildren(...this.renderLesson(lesson));
    else this.panel.replaceChildren(...this.renderPractice(lesson));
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
        el('p', 'question', 'Jetzt werfen: Trage dein Ergebnis ein. Die Vorschau ist aktiv – verändere α und v₀ mit den Pfeiltasten und beobachte, was mit der Kurve passiert.'),
        this.renderAnswerForm('solution'),
      );
      if (this.note) body.append(this.renderNote());
    }
    if (this.phase > 0) body.append(button('back', '‹ Zurück', () => this.stepBack(lesson)));
    return [chips, body];
  }

  private renderStep(lesson: Lesson, next: (label?: string) => HTMLButtonElement): HTMLElement[] {
    const step = lesson.steps[this.stepIndex];
    const nodes: HTMLElement[] = [el('p', 'progress', `Schritt ${this.stepIndex + 1} von ${lesson.steps.length}`)];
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

  // ── Trainieren and Prüfung ──

  private renderPractice(lesson: Lesson | undefined): HTMLElement[] {
    const nodes: HTMLElement[] = [];
    const bar = el('div', 'chips');
    for (const kind of ['solution', 'formula'] as const) {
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
    nodes.push(bar, this.renderAnswerForm(this.inputKind));

    if (!this.exam && lesson) {
      // Hints follow the working: each one reveals the idea of the next step, never a number.
      lesson.steps.slice(0, this.tips).forEach((step, i) => nodes.push(el('p', 'theory', `Tipp ${i + 1}: ${step.prompt.replace(/=\s*$/, '')} — ${step.hint}`)));
      if (this.note) nodes.push(this.renderNote());
    }
    return nodes;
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
      input.oninput = () => (this.typed[id] = input.value);
      if (locked !== undefined) {
        input.value = locked;
        input.disabled = true;
      }
      if (label) form.append(el('label', '', label));
      form.append(input);
      return input;
    };

    let read: () => Attempt;
    let launch: (attempt: Attempt) => string | null;
    let preview: (attempt: Attempt) => string | null;
    if (kind === 'solution') {
      const lock = game.level.lockAngle;
      const angle = field('angle', 'α =', 'Winkel', lock === undefined ? undefined : String(lock));
      form.append(el('label', '', '°'));
      const speedFree = game.effectiveGravity === 0;
      const speed = field('speed', 'v₀ =', speedFree ? 'beliebig' : 'Geschwindigkeit');
      read = () => ({ angle: lock ?? parseNumber(angle.value), speed: speedFree && speed.value.trim() === '' ? game.level.aim.speed : parseNumber(speed.value) });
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
        ? 'Brüche wie 4/3 und Kommas sind erlaubt. Vorschau zeigt, wo deine Werte landen – zählt aber als Hilfe.'
        : `Ausmultiplizierte Funktionsgleichung der Flugbahn. Sie muss durch A(${num(game.level.launcher.x)} | ${num(game.level.launcher.y)}) gehen.`;
    wrapper.append(form, message, el('p', 'hint', hint));
    return wrapper;
  }
}
