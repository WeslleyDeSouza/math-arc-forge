# ArcForge

### Mathematics in Motion.

**Understand the theory. Apply the mathematics. Experience the result. Master the concept.**

An interactive playground for applied mathematics, computational physics, and artificial intelligence, built from first principles.

`TypeScript` · `PixiJS` · `Physics` · `Machine Learning`

![A paper ball in flight: the trajectory, its vertex and the tangent that gives the flight direction, with the live inspector showing f(x), f′(x), α and v₀](docs/screenshots/flight-tangent.jpg)

*The flight path is a function. The inspector shows f(x), its derivative and the tangent at the current position while the paper ball flies into the poster tube.*

| Guided learning | Preview and "what is sought" |
| --- | --- |
| ![Guided lesson: choosing the approach, with feedback and the theory behind it](docs/screenshots/guided-lesson.jpg) | ![Preview of entered values: the curve passes over the book stack and misses the bin, with f(24) compared to the target](docs/screenshots/preview-sought.jpg) |
| Four phases: understand, choose the approach, calculate step by step, throw. Every answer option explains why it is right or wrong. | Check your values before throwing: the curve shows where they lead, and the overlay marks what the exercise asks for. |

![Menu with the four support levels, the exercises per topic and the Mathematical Mastery dashboard](docs/screenshots/menu-mastery.jpg)

*Support fades as competence grows: Lernen, Trainieren, Prüfung. The mastery dashboard recommends the next unit and schedules reviews.*

## About

ArcForge is an experimental engineering project that transforms mathematical concepts into interactive, visual simulations.

Inspired by projectile-based games, the project explores the mathematics behind motion, trajectories, collisions, and optimization. The setting is a classroom: you flick paper balls, paper planes and erasers from a ruler-and-rubber-band launcher at bullseye stickers and into the waste-paper bin, and the only way to hit reliably is to do the maths first.

Rather than relying on an existing physics engine, ArcForge implements the underlying mathematical and physical models from scratch, making their behaviour transparent, explainable, and interactive.

The project bridges software engineering and my academic studies in Business Artificial Intelligence at FHNW, Switzerland.

## Motivation

Mathematics becomes more meaningful when it solves tangible problems.

ArcForge explores questions such as:

- How can mathematical functions describe physical motion?
- How can derivatives determine the direction of a moving object?
- How can intersections be used for collision detection?
- How can optimization algorithms find the best trajectory?
- How can an intelligent agent learn from unsuccessful attempts?

The goal is not simply to build a game, but to understand and implement the mathematics that makes it possible.

The same holds for the player. Success is not the number of levels completed, but being able to solve an exercise you have never seen, without help.

## Every level is an exam exercise

Each level is written like an exercise from a maths exam (a *Prüfungsaufgabe*). The numbers are chosen so that solving the exercise on paper gives you exactly the launch angle α and the launch speed v₀, or the function f(x) of the flight path. If the calculation was right, the throw hits.

The exercise texts and the interface are in German, as they are at school. Coordinates are grid units (Längeneinheiten). Each exercise brings its own coordinate system, so the numbers on screen are the numbers of the exercise, small and negative ones included.

There are 13 exercises. Seven are written for the game; six are modelled on the exercise sheets and the mock exam of my mathematics module at FHNW, in my own wording but with the original functions and points, so solving the sheet by hand gives the numbers the game needs. The menu shows the source of each of these.

| # | Topic | Title | Ammunition | What you compute | Based on |
|---|---|---|---|---|---|
| 1 | Lineare Funktionen | Gerade durch zwei Punkte | Papierflieger | Slope m, intercept b and slope angle α of the line through A(4 \| 3) and the bullseye B(24 \| 13), through a gap in the bookshelf. No gravity: the path is a straight line. | Own exercise |
| 2 | Lineare Funktionen | Schnittpunkt zweier Geraden | Papierflieger | The intersection S of g(x) = 0.25x + 5 and h(x) = −0.5x + 20, then the line through A(4 \| 3) and S. | Own exercise |
| 3 | Lineare Funktionen | Spiegelung: Einfallswinkel = Ausfallswinkel | Radiergummi | A bank shot. Mirror B(20 \| 12) at the line x = 30 to B′, aim at B′, and determine m and α. | Own exercise |
| 4 | Lineare Funktionen | Steigung aus zwei Punkten | Papierflieger | m = Δy / Δx, the equation and the root of the line through P(−3 \| 3) and Q(3 \| 1). Bullseyes sit in Q and in the root. | FHNW sheet "Lineare und Quadratische Funktion", exercise 1 |
| 5 | Lineare Funktionen | Senkrechte Geraden | Papierflieger | The intersection S of f₁: y = 2x + 1 and f₂: y = −x/2 + 6, the line from A(−2 \| 2) through S and its angle, and why f₁ ⊥ f₂. | Same sheet, exercise 3 |
| 6 | Quadratische Funktionen | Scheitelpunktform | Papierkugel or Radiergummi | The parabola with vertex S(14 \| 10) through A(4 \| 3) that clears a stack of books and drops into the bin at K(24 \| 3); from it α and v₀. | Own exercise |
| 7 | Quadratische Funktionen | Nullstelle gesucht | Papierkugel or Radiergummi | With the angle locked at 45°, the k for which x = 28 is a root of f(x) − 1.6, and from it v₀. | Own exercise |
| 8 | Quadratische Funktionen | Waagrechter Wurf | Papierflieger | A horizontal throw (α = 0°) under a quarter of normal gravity that has to pass through B(20 \| 1.6): k and v₀. | Own exercise |
| 9 | Quadratische Funktionen | Parabel durch drei Punkte | Papierkugel or Radiergummi | The system of three equations for the parabola through A(1 \| 0), B(3 \| 2) and C(5 \| −4), giving a = −1, b = 5, c = −4; its roots and vertex; from it α and v₀. | Same sheet, exercise 4 |
| 10 | Quadratische Funktionen | Scheitelpunkt gegeben | Papierkugel or Radiergummi | b and c of f(x) = −x² + bx + c with vertex S(4 \| 3), then α and v₀ for a throw from A(2 \| −1) into the bin at x = 6. | Same sheet, exercise 5 (mirrored to open downwards) |
| 11 | Differentialrechnung | Tangente an die Flugbahn | Papierkugel or Radiergummi | A trajectory with f(22) = 6 and f′(22) = −1, so that the paper ball enters a poster tube along t(x) = −x + 28 in exactly the tube's direction: m, k, α and v₀. | Own exercise |
| 12 | Differentialrechnung | Scheitel und Tangente | Papierkugel or Radiergummi | For f(x) = −x² + 4x − 3: roots, the vertex from f′(x) = 0, and the tangent in P(3 \| 0). The throw starts in the left root, hits a bullseye in the vertex and enters a tube along the tangent. | FHNW sheet "Ableitungen, Differentialrechnung", exercise 2 |
| 13 | Differentialrechnung | Zwei Tangenten, ein Schnittpunkt | Papierflieger | For f(x) = x² + 4x + 3: roots, f′(x), the tangents t₁ in the smaller root and t₂ in the y-intercept, their intersection T, and the angle of a straight glide along t₁. | FHNW mock exam, exercise 1 |

The levels are plain data in [`apps/game/src/levels.ts`](apps/game/src/levels.ts) and [`apps/game/src/levels-fhnw.ts`](apps/game/src/levels-fhnw.ts), each with its worked solution. Every one of the 13 was checked in the browser by typing α and v₀ from its worked solution: each is a hit at the first attempt.

### Four levels of support

Before an exercise you choose how much support you get. The support fades as your competence grows.

| | Theory | Approach | Steps | Error analysis | Curve preview | XP |
|---|---|---|---|---|---|---|
| **Lernen** | Explained | Asked, with feedback on every option | Guided, checked one by one | Immediately | In the last phase | ×1 |
| **Trainieren** | – | – | Hints on demand | Immediately | After the throw | ×2 |
| **Prüfung** | – | – | – | At the end | – | ×3 |
| **Frei spielen** | – | – | – | – | Live, while aiming | ×1 |

- **Lernen** leads through an exercise in four phases. *Verstehen*: what is given, what is sought. *Ansatz*: pick the right method among plausible wrong ones, and read why each is right or wrong. *Rechnen*: enter the intermediate results one at a time. *Werfen*: enter the result and watch it fly.
- **Trainieren**: you calculate on paper and type either α and v₀, or the function f(x) = a·x² + b·x + c (or m·x + b), from which the throw is derived. Hints are available one at a time; each gives the idea of the next step, never a number. After a miss the game tells you what probably went wrong.
- **Prüfung**: five exercises drawn from all topics, randomly generated ones among the candidates. One attempt each, no hints, no worked solution, the clock runs. Topic and title are hidden, so nothing tells you which method to use. The evaluation, with the error analysis for every miss, comes at the end.
- **Frei spielen**: simply aim and throw. Drag the ammunition or use the arrow keys and watch the curve change. For breaks and for experimenting.

Inputs accept a decimal comma and simple fractions such as `4/3`.

### Error analysis

A miss is not just "wrong". The game compares your answer with the correct one and checks whether it matches a typical slip: Δx and Δy swapped, the slope entered instead of the angle, a sign error, the calculator in radians, vx instead of v₀, a missing factor 2. It sorts the mistake into one of four kinds, each with its own remedy: wrong approach, calculation error, application, or rounding. When the result alone does not reveal the mistake, it says in which direction you are off.

### Random exercises

Remembering a result is not understanding a method. For three exercise types (line through two points, intersection of two lines, parabola from its vertex) the game generates new numbers every time, complete with task text, worked solution and guided lesson. `Enter` after a hit brings the next one.

### Mathematical Mastery

The menu shows a mastery value for each of eight skills, from *Steigung & Geradengleichung* to *Ableitung & Tangente*. The value rises substantially only when you solve exercises without help; guided or hinted solutions lift it a little and never lower it. Each unaided success doubles the time until a skill is due for review (1, 2, 4, 8 days). From this the game recommends the next unit: the skill to practise, with which support level, and why.

### Ammunition and targets

| Ammunition | Behaviour |
|---|---|
| Papierkugel (paper ball) | Normal gravity, hardly bounces. |
| Papierflieger (paper plane) | Glides: only a quarter of the gravity acts on it. |
| Radiergummi (eraser) | Bounces perfectly elastically and without friction. |

Targets are the Zielscheibe (a bullseye sticker, hit it anywhere) and the Mülleimer (a waste-paper bin, which only counts when the paper drops in from above). Stacks of books and cardboard ramps are in the way.

### Stars and XP

An exercise solved at the first attempt earns three stars, within three attempts two, otherwise one. XP = stars × 10 × the multiplier of the support level. Stars and XP are the game layer; mastery is the measure that counts. Both are kept in the browser's local storage (`arcforge-progress-v1` and `arcforge-mastery-v1`).

## Learning scope

Eight topics, each mapped to something the game needs. They are the categories of the game's menu. Topics 1–3 are implemented; 4–8 are listed in the menu as "bald" (coming soon).

| # | Topic | In the game | Status |
|---|---|---|---|
| 1 | Lineare Funktionen | Lines, slopes, obstacles | Implemented |
| 2 | Quadratische Funktionen | Trajectories, roots, vertices | Implemented |
| 3 | Differentialrechnung | Tangents, flight direction, rates of change | Implemented |
| 4 | Kurvendiskussion | Automatic trajectory analysis | Planned |
| 5 | Optimierung | Auto-aim with gradient descent | Planned |
| 6 | Wahrscheinlichkeitsrechnung | Wind, random deviations, hit probability | Planned |
| 7 | Statistik | Hit rate, mean, variance, normal distribution | Planned |
| 8 | Machine Learning | Train a model that aims by itself | Planned |

The module also covers Funktionsscharen and Ortskurven, deskriptive and bivariate Statistik, Kombinatorik, and diskrete and stetige Verteilungen. These are planned for categories 4–8.

## Development phases

| Phase | Focus | Tag | Status |
|---|---|---|---|
| 01 Mathematical Foundation | Linear and quadratic functions, systems of equations, roots, vertices. | Mathematics | Done |
| 02 Computational Physics | Trajectories, gravity, collisions and motion. | Physics | In progress |
| 03 Interactive Visualization | Live derivatives, tangents, coordinate systems and mathematical inspector. | PixiJS | Partially done |
| 04 Numerical Optimization | An algorithm computes the optimal launch parameters by itself. | Gradient Descent | Planned |
| 05 Intelligent Agents | An agent learns from its attempts and improves its strategy. | Machine Learning | Planned |

## Mathematical foundations

| Concept | Application |
|---|---|
| Linear functions | Surfaces, slopes and obstacles |
| Quadratic functions | Projectile trajectories |
| Systems of equations | Reconstructing trajectories from coordinates |
| Roots | Calculating landing positions |
| Vertices | Determining maximum flight altitude |
| Intersections | Collision detection |
| Differential calculus | Local rates of change and motion |
| Tangents and normals | Direction and surface interactions |
| Optimization | Finding optimal launch parameters |
| Probability | Modelling uncertainty |
| Statistics | Analysing simulation results |
| Machine learning | Learning optimal strategies |

Every formula used in the code is listed, with the file it lives in, in the formula reference of [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Capabilities

### Interactive Physics Playground (implemented)

- Projectile motion, with gravity configurable per level and per ammunition (zero gravity turns the flight into a linear function)
- Configurable launch angle and velocity, or a launch derived from a typed function
- Mathematical trajectory visualization on a coordinate grid, with a coordinate system per exercise and the axes drawn in
- Collision detection: circle against circle, axis-aligned box and line segment
- Collision response with restitution and Coulomb friction
- Sensor bodies for targets

### Mathematical Inspector (implemented for topics 1–3)

- Live function equation f(x) and first derivative f′(x) of the current throw
- Launch angle, launch speed and launch slope f′(x₀), with the tangent at the launch point
- Vertex and root
- Predicted first intersection with an obstacle (line/parabola intersection)
- In flight: the tangent at the projectile and f′(x) = vy/vx, live
- The trail of the previous attempt stays visible for comparison

Still to come: second derivative and a full curve analysis (Kurvendiskussion).

### Learning Engine (implemented for topics 1–3)

- Guided lessons in four phases for all 13 exercises
- Error classification by reproducing typical slips
- Mastery tracking per skill, counting only unaided work as evidence
- Spaced repetition and a recommended next unit
- Exam mode with mixed topics, one attempt, timing and a final evaluation
- Random exercises for three exercise types

### Optimization Lab (planned)

- Automatic trajectory calculation
- Objective and loss functions
- Gradient descent
- Numerical optimization
- Comparison of optimization strategies

### Artificial Intelligence Lab (planned)

- Automated targeting
- Learning from simulation data
- Model evaluation
- Reinforcement learning experiments

## Getting started

Requires Node.js and npm.

```bash
npm install        # install dependencies
npm run dev        # start the Vite dev server
npm test           # run the unit and validation tests (Vitest)
npm run typecheck  # TypeScript check without emitting
npm run build      # typecheck, then production build into dist/
npm run art        # regenerate the SVG artwork
```

## Controls

| Input | Action |
|---|---|
| Drag the ammunition | Aim and throw on release (when the preview is active) |
| `↑` / `↓` | Launch angle in steps of 0.1° (when the preview is active) |
| `←` / `→` | Launch speed in steps of 0.05 (when the preview is active) |
| `Shift` + arrow | Coarse steps (×10) |
| `Space` | Throw (when the preview is active) |
| `1` – `3` | Choose the ammunition, where an exercise allows several |
| `H` | Show the worked solution (counts as help) |
| `M` | Toggle the math overlay |
| `G` | Show or hide what the exercise asks for ("👁 Gesucht"): the unknown angle and speed at the launch point, the target coordinates and the list of sought quantities. It marks the question, never the answer |
| `R` | Restart the exercise |
| `Enter` | Next exercise, or a new random one, after a hit |
| `Esc` | Open or close the menu |

The preview is active in Frei spielen and in the last phase of Lernen. Otherwise you type into the learning panel below the scene and throw with its button.

Next to "Werfen", the button "👁 Vorschau" checks the entered values without throwing: the curve grows from the launch point to where it would end, with the landing point and, at each target, the height of the curve compared with the target. It counts as help, so a solve after it is not recorded as unaided, and it is not available in Prüfung.

The buttons "‹ Zurück" and "Weiter ›" at the bottom left switch to the previous or next exercise; for a random exercise, "Weiter ›" generates a new one. In Lernen, a "‹ Zurück" button in the panel goes one phase or one calculation step back. In Prüfung the navigation buttons are hidden and `H`, `R` and the ammunition keys are disabled.

## Architecture

The mathematical core is independent of the rendering framework.

- **Math Engine** (`libs/math`): Mathematical functions, derivatives, equations and numerical methods.
- **Physics Engine** (`libs/physics`): Motion, gravity, trajectories and collisions.
- **Renderer** (`libs/renderer/pixi`): GPU-accelerated 2D visualization using PixiJS.
- **Learning Engine** (`libs/learning`): Lessons, error classification, mastery tracking and adaptive recommendation. No UI, no rendering.
- **Application** (`apps/game`): The game on a PixiJS canvas, plus a DOM overlay for the menu and the learning panel. Currently a plain Vite + TypeScript shell; an Angular shell with inspector panels and labs is planned.
- **AI Engine** (`libs/ai`): Optimization and learning algorithms. Planned.

The design decisions and the reasons behind them are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Library or custom implementation?

| Concern | Solution |
|---|---|
| Graphics and sprites | PixiJS |
| Animations | PixiJS |
| Particle rendering | PixiJS |
| Trajectories | Custom |
| Collision detection and response | Custom |
| Differential calculus | Custom |
| Optimisation algorithms | Custom (planned) |
| Probability | Custom (planned) |

### Project structure

```text
.
├── apps/
│   └── game/                 The game (Vite root)
│       ├── index.html
│       ├── public/assets/    Generated SVG artwork (8 files)
│       └── src/
│           ├── main.ts       Starts PixiJS, loads the textures
│           ├── game.ts       Game loop, input, launch, inspector, rendering
│           ├── ui.ts         Menu, learning panel, exam, mastery dashboard (DOM)
│           ├── lessons.ts    Skills and the guided lesson of every exercise
│           ├── generators.ts Random exercises
│           ├── levels.ts     Own exercises, ammunition, categories, level order
│           ├── levels-fhnw.ts  Exercises modelled on the FHNW course sheets
│           └── style.css     Menu and learning panel, styled as squared paper
├── libs/
│   ├── math/                 @arcforge/math      functions, derivatives, intersections
│   ├── physics/              @arcforge/physics   trajectory, rigid bodies, collisions, world
│   ├── learning/             @arcforge/learning  lessons, error classifier, mastery, recommendation
│   ├── renderer/pixi/        @arcforge/renderer  camera, function plotting, particles
│   ├── statistics/           empty, planned
│   └── ai/                   empty, planned
├── tools/
│   └── generate-art.mjs      Procedural, seeded SVG art generator (npm run art)
├── docs/
│   └── ARCHITECTURE.md       Architecture decisions and formula reference
├── aliases.mjs               Import aliases shared by Vite and Vitest
├── vite.config.mjs
├── vitest.config.mjs
└── tsconfig.json
```

## Technology stack

| Layer | Technology |
|---|---|
| Application | Vite + TypeScript today; Angular shell planned |
| Programming language | TypeScript |
| Rendering | PixiJS v8 |
| Menu and text input | Plain DOM and CSS |
| Mathematics | Custom implementation |
| Physics | Custom implementation |
| Learning engine | Custom implementation |
| Artwork | Procedurally generated SVG (Node script) |
| Artificial intelligence | TypeScript / Python (planned) |
| Testing | Vitest: unit and mathematical validation tests |

The libraries do not depend on the application framework, so they can be reused unchanged when the Angular shell arrives.

## Roadmap

- [x] Mathematical core (linear and quadratic functions, derivatives, tangents, intersections)
- [x] Interactive projectile simulation
- [x] Collision detection
- [x] Mathematical inspector (function, derivative, vertex, root, predicted intersection)
- [x] Differential calculus visualization, basic (launch tangent, live tangent and f′(x) in flight; curve analysis is open)
- [x] Menu and progress (stars, XP)
- [x] Learning engine: four support levels, guided lessons, error analysis, mastery tracking, spaced repetition, exam mode
- [x] Random exercises (three generators)
- [ ] Exercises for categories 4–8
- [ ] Numerical optimization
- [ ] Probability and statistical analysis
- [ ] Intelligent targeting agent
- [ ] Reinforcement learning experiments
- [ ] Angular application shell

### Ideas / backlog

- Card houses and stacks of books that topple over. This needs rotating rigid bodies and box–box collision, which the physics engine does not have yet.
- Bonus targets.
- Statistics and probability exercises: outlier fences, a flight along the regression line, a target at expected value ± σ, normally distributed wind. They need engine features that do not exist yet, such as random scatter and landing-zone targets.
- Inside `libs/learning`: a separate hint engine and exercise generator. Today hints live in the lesson steps and the generators in `apps/game`.
- "Theory misunderstood" as its own kind of mistake; today the classifier knows approach, calculation, application and precision.
- Math Lab: a sandbox where each concept can be explored independently of the levels (theory → TypeScript implementation → interactive visualisation).
- Better sprites: CC0 art packs (Kenney.nl, OpenGameArt), or photographs of real crumpled paper.

## Engineering principles

- Understand before abstracting.
- Implement mathematical foundations from first principles.
- Separate computation from visualization.
- Validate mathematical models through automated tests.
- Make complex systems explainable.

## Project status

ArcForge is an early-stage educational and experimental engineering project.

**Working today:** topics 1–3 (linear functions, quadratic functions, differential calculus) with 13 exam exercises, six of them modelled on FHNW course sheets, plus random exercises for three exercise types; four support levels from guided learning to a timed exam; error analysis; mastery tracking with spaced repetition and a recommended next unit; three kinds of ammunition; the live inspector; and a custom physics engine. 38 tests pass (math 13, physics 8, learning 13, lessons 4); the analytic trajectory and the simulation are tested against each other, and every lesson's expected angle is tested against its expected function. All 13 exercises were verified in the browser with their worked solutions.

**Not yet built:** exercises for categories 4–8, automatic curve analysis (Kurvendiskussion), gradient-descent auto-aim, probability (wind, random deviation), statistics, the machine learning agent, and the Angular shell. `libs/statistics` and `libs/ai` are empty placeholders. Everything marked "planned" above is the intended roadmap, not existing functionality.

---

**ArcForge — Mathematics in Motion.**

Built to explore the intersection of software engineering, mathematics, physics, and artificial intelligence.
