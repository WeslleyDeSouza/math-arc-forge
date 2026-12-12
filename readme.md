# ArcForge

### Mathematics in Motion.

An interactive playground for applied mathematics, computational physics, and artificial intelligence, built from first principles.

`TypeScript` · `PixiJS` · `Physics` · `Machine Learning`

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

## Every level is an exam exercise

Each level is written like an exercise from a maths exam (a *Prüfungsaufgabe*). The numbers are chosen so that solving the exercise on paper gives you exactly the launch angle α and the launch speed v₀, or the function f(x) of the flight path. If the calculation was right, the throw hits.

The exercise texts and the interface are in German, as they are at school. Coordinates are grid units (Längeneinheiten) on a 36 × 18 coordinate system, and every throw starts in A(4 | 3). The seven current exercises:

| # | Topic | Title | Ammunition | What you compute |
|---|---|---|---|---|
| 1 | Lineare Funktionen | Gerade durch zwei Punkte | Papierflieger | Slope m, intercept b and slope angle α of the line through A and the bullseye B(24 \| 13), through a gap in the bookshelf. No gravity: the path is a straight line. |
| 2 | Lineare Funktionen | Schnittpunkt zweier Geraden | Papierflieger | The intersection S of g(x) = 0.25x + 5 and h(x) = −0.5x + 20, then the line through A and S. |
| 3 | Lineare Funktionen | Spiegelung: Einfallswinkel = Ausfallswinkel | Radiergummi | A bank shot. Mirror B(20 \| 12) at the line x = 30 to B′, aim at B′, and determine m and α. |
| 4 | Quadratische Funktionen | Scheitelpunktform | Papierkugel, Radiergummi or Papierflieger | The parabola with vertex S(14 \| 10) through A that clears a stack of books and drops into the bin at K(24 \| 3); from it α and v₀. |
| 5 | Quadratische Funktionen | Nullstelle gesucht | Papierkugel, Radiergummi or Papierflieger | With the angle locked at 45°, the k for which x = 28 is a root of f(x) − 1.6, and from it v₀. |
| 6 | Quadratische Funktionen | Waagrechter Wurf | Papierflieger | A horizontal throw (α = 0°) under a quarter of normal gravity that has to pass through B(20 \| 1.6): k and v₀. |
| 7 | Differentialrechnung | Tangente an die Flugbahn | Papierkugel, Radiergummi or Papierflieger | A trajectory with f(22) = 6 and f′(22) = −1, so that the paper ball enters a poster tube along t(x) = −x + 28 in exactly the tube's direction: m, k, α and v₀. |

The levels are plain data in [`apps/game/src/levels.ts`](apps/game/src/levels.ts), each with its worked solution.

### Three ways to play

The game mode decides how much of the work you do yourself, and how much it is worth.

| Mode | What you do | XP |
|---|---|---|
| **Frei zielen** | Drag the ammunition or use the arrow keys, with a live preview of the curve. For experimenting. | ×1 |
| **Lösung eingeben** | Calculate on paper and type only α and v₀. No preview. | ×2 |
| **Formel eingeben** | Type the function, f(x) = a·x² + b·x + c or f(x) = m·x + b. The throw is derived from it. | ×3 |

In the two calculation modes the curve is hidden until you throw, so there is nothing to read off the screen. Inputs accept a decimal comma and simple fractions such as `4/3`.

### Ammunition and targets

| Ammunition | Behaviour |
|---|---|
| Papierkugel (paper ball) | Normal gravity, hardly bounces. |
| Papierflieger (paper plane) | Glides: only a quarter of the gravity acts on it. |
| Radiergummi (eraser) | Bounces perfectly elastically and without friction. |

Targets are the Zielscheibe (a bullseye sticker, hit it anywhere) and the Mülleimer (a waste-paper bin, which only counts when the paper drops in from above). Stacks of books and cardboard ramps are in the way.

### Stars, XP and ranks

An exercise solved at the first attempt earns three stars, within three attempts two, otherwise one. XP = stars × 10 × mode multiplier. The best result per exercise is kept in the browser's local storage, and the total XP decides your rank, from *Erstklässler* up to *Parabel-Profi*.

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
- Mathematical trajectory visualization on a coordinate grid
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
| Drag the ammunition | Aim and throw on release (Frei zielen only) |
| `↑` / `↓` | Launch angle in steps of 0.1° (Frei zielen only) |
| `←` / `→` | Launch speed in steps of 0.05 (Frei zielen only) |
| `Shift` + arrow | Coarse steps (×10) |
| `Space` | Throw (Frei zielen only) |
| `1` – `3` | Choose the ammunition, where an exercise allows several |
| `H` | Show the worked solution |
| `M` | Toggle the math overlay |
| `R` | Restart the exercise |
| `Enter` | Next exercise, after solving one |
| `Esc` | Open or close the menu |

In the modes Lösung eingeben and Formel eingeben you type into the answer panel and throw with its button.

## Architecture

The mathematical core is independent of the rendering framework.

- **Math Engine** (`libs/math`): Mathematical functions, derivatives, equations and numerical methods.
- **Physics Engine** (`libs/physics`): Motion, gravity, trajectories and collisions.
- **Renderer** (`libs/renderer/pixi`): GPU-accelerated 2D visualization using PixiJS.
- **Application** (`apps/game`): The game on a PixiJS canvas, plus a DOM overlay for the menu and the answer panel. Currently a plain Vite + TypeScript shell; an Angular shell with inspector panels and labs is planned.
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
│           ├── ui.ts         Menu, answer panel, progress (DOM)
│           ├── levels.ts     Exercises, ammunition, categories
│           └── style.css     Menu and answer panel, styled as squared paper
├── libs/
│   ├── math/                 @arcforge/math      functions, derivatives, intersections
│   ├── physics/              @arcforge/physics   trajectory, rigid bodies, collisions, world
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
- [x] Game modes, menu and progress (stars, XP, ranks)
- [ ] Numerical optimization
- [ ] Probability and statistical analysis
- [ ] Intelligent targeting agent
- [ ] Reinforcement learning experiments
- [ ] Angular application shell

### Ideas / backlog

- Card houses and stacks of books that topple over. This needs rotating rigid bodies and box–box collision, which the physics engine does not have yet.
- Bonus targets.
- Better sprites: CC0 art packs (Kenney.nl, OpenGameArt), or photographs of real crumpled paper.

## Engineering principles

- Understand before abstracting.
- Implement mathematical foundations from first principles.
- Separate computation from visualization.
- Validate mathematical models through automated tests.
- Make complex systems explainable.

## Project status

ArcForge is an early-stage educational and experimental engineering project.

**Working today:** topics 1–3 (linear functions, quadratic functions, differential calculus) with seven exam exercises, three game modes, three kinds of ammunition, the menu with stars, XP and ranks, the live inspector, and a custom physics engine. The math and physics libraries are covered by 21 tests; the analytic trajectory and the simulation are tested against each other.

**Not yet built:** automatic curve analysis (Kurvendiskussion), gradient-descent auto-aim, probability (wind, random deviation), statistics, the machine learning agent, and the Angular shell. `libs/statistics` and `libs/ai` are empty placeholders. Everything marked "planned" above is the intended roadmap, not existing functionality.

---

**ArcForge — Mathematics in Motion.**

Built to explore the intersection of software engineering, mathematics, physics, and artificial intelligence.
