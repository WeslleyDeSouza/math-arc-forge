# ArcForge architecture

This document has two parts:

- **Part A** records the architecture decisions and why they were made.
- **Part B** is a reference of every formula the code uses, with the file it lives in.

German school terms are given in parentheses where the code or the game uses them.

Paths are relative to the repository root. The libraries are imported through the aliases `@arcforge/math` (`libs/math`), `@arcforge/statistics` (`libs/statistics`), `@arcforge/probability` (`libs/probability`), `@arcforge/physics` (`libs/physics`), `@arcforge/learning` (`libs/learning`) and `@arcforge/renderer` (`libs/renderer/pixi`).

---

## Part A — Architecture decisions

### A1. Mathematics and physics from scratch, PixiJS only for rendering

- **Decision:** Functions, derivatives, intersections, trajectories, collision detection and collision response are written by hand. PixiJS draws sprites, lines, text and particles and does nothing else.
- **Why:** The project exists to learn the mathematics. A physics engine would hide exactly the parts that are the point. Drawing pixels on a GPU teaches nothing about the curriculum, so a library is the right tool there.
- **Consequence:** The physics is small and has known gaps (see A30), but every line can be explained with school mathematics, and every formula can be tested in isolation.

### A2. Libraries do not depend on the application, and the core does not depend on the renderer

- **Decision:** Dependencies point one way only:

  ```text
  apps/game ──► libs/renderer/pixi ──► libs/math
      │                                   ▲
      ├───────► libs/physics ─────────────┘
      │
      ├───────► libs/learning             (imports nothing)
      ├───────► libs/statistics           (imports nothing)
      └───────► libs/probability          (imports nothing)
  ```

  `libs/math` imports nothing. `libs/physics` imports only `@arcforge/math`. `libs/renderer/pixi` imports `@arcforge/math` and `pixi.js`; it does not know the physics. `libs/learning`, `libs/statistics` and `libs/probability` import nothing at all (A20, A31). Only the game knows all six.
- **Why:** Computation stays separate from visualization. The math, statistics, probability, physics and learning libraries run in Node without a browser, which is what makes the Vitest suite fast and simple.
- **Consequence:** The renderer could be replaced, or the libraries reused in another shell (A18), without touching math or physics. Nothing in `libs/math` or `libs/physics` may import `pixi.js` or DOM APIs.

### A3. World coordinates are grid units with y pointing up; a Camera maps to the screen

- **Decision:** All positions, speeds and sizes in math, physics and levels are in grid units (Längeneinheiten), with y growing upwards. Each level shows a window of this world, by default 0…36 × 0…18 (A19), whose bottom edge is the floor. `Camera` (`libs/renderer/pixi/camera.ts`) converts to pixels, where y grows downwards.
- **Why:** The coordinates in the game must be the coordinates in the exercise. A point A(4 | 3) in the task text is `vec(4, 3)` in the code, and it sits on the grid line 4 of the drawn coordinate system. The same holds for P(−3 | 3). Screen coordinates would flip every sign and make the formulas unreadable.
- **Consequence:** The world→screen map is itself a pair of linear functions (see B14), so window size and zoom never leak into physics. Gravity is the vector (0, −g) with g = 9.81 units/s².

### A4. An analytic `Trajectory` next to the simulated `PhysicsWorld`

- **Decision:** There are two independent descriptions of a flight. `Trajectory` (`libs/physics/trajectory.ts`) is the closed form: x(t), y(t) and, with time eliminated, a `QuadraticFunction` y(x). `PhysicsWorld` (`libs/physics/world.ts`) advances bodies step by step and resolves collisions.
- **Why:** The closed form is what the exercises are about: it has a vertex, roots and a derivative, and it feeds the inspector and the aiming preview. The simulation is needed as soon as something is hit, because a bounce has no simple closed form.
- **Consequence:** Each validates the other. `libs/physics/physics.test.ts` simulates 120 steps of 1/60 s and requires the result to match `Trajectory.positionAt(2)` to 6 decimals; other tests require y(x) to agree with the parametric form and the apex to equal the vertex of the parabola. The game marks the analytic path as invalid at the first real impact (`flightValid` in `apps/game/src/game.ts`) and stops drawing it.

### A5. Exact constant-acceleration integrator instead of explicit Euler

- **Decision:** `RigidBody.integrate` uses the kinematic equations `x ← x + v·dt + ½·a·dt²`, `v ← v + a·dt`.
- **Why:** The only force is gravity, which is constant. Under constant acceleration these equations are not an approximation but the exact solution, for any step size. Explicit Euler (`x ← x + v·dt`) leaves out the `½·a·dt²` term in every step. The omissions add up to a drift of `½·a·T·dt` after time T: with g = 9.81, T = 2 s and dt = 1/60 s that is about 0.16 units, enough to miss a target that the calculation on paper says you hit.
- **Consequence:** Free flight matches the analytic parabola to rounding error, so a correct exam answer is a hit. The wind of A31 keeps this property: it is a constant extra acceleration per throw (`RigidBody.acceleration`, added to gravity in `PhysicsWorld.step`), and a sum of constant accelerations is still constant. If a non-constant force is added later (drag, gusts that change during a flight), the integrator is no longer exact and has to be reconsidered.

### A6. Fixed physics timestep of 1/240 s with an accumulator

- **Decision:** `Game.frame` adds the elapsed frame time (capped at 0.05 s) to an accumulator and steps the world in increments of `FIXED_DT = 1/240` s as often as they fit. `PhysicsWorld.step(dt)` itself accepts any `dt`; the fixed step is the game's policy.
- **Why:** The integrator is exact in free flight (A5), but collisions are not: overlap is detected only after a move. A small, constant step keeps penetration depths small, keeps fast bodies from passing through thin obstacles, and makes the same throw give the same result on a 60 Hz and a 144 Hz display.
- **Consequence:** The maximum launch speed is 22 units/s, so the ammunition moves at most about 0.09 units per step at launch; its radius is 0.3 in the default view. In the small view windows of A19 the radius shrinks, but the speeds those exercises need are far below the maximum (about 5 to 9 units/s). Physics cost is independent of the frame rate. There is no continuous collision detection.

### A7. Inverse mass, so static bodies need no special case

- **Decision:** `RigidBody` stores `invMass = 1/m`, and `0` for static bodies (`libs/physics/rigid-body.ts`).
- **Why:** Every impulse formula divides by mass. With inverse mass the division becomes a multiplication, and a static body, being "infinitely heavy", simply contributes 0: it receives no velocity change and no position correction.
- **Consequence:** `resolveCollision` has one code path for moving–moving and moving–static pairs. Only two guards remain: `integrate` returns early for static bodies, and a pair of two static bodies is skipped.

### A8. Impulse-based collision response with restitution, Coulomb friction and a resting threshold

- **Decision:** A contact is resolved in three steps (`libs/physics/collision.ts`): push the bodies apart along the contact normal, apply a normal impulse scaled by the restitution e (Stosszahl), then apply a tangential friction impulse limited to μ·j. The pair uses `e = max(e_a, e_b)` and `μ = √(μ_a·μ_b)`. If the approach speed is below 0.6, e is set to 0.
- **Why:** Impulses change velocity directly, which needs no forces, no springs and no stiff equations, and follows from conservation of momentum. The maximum for e means the bouncier material wins: an eraser bounces off a wall although the wall itself is not bouncy, paper does not. The geometric mean for μ means that one frictionless partner makes the whole contact frictionless. Without the resting threshold a body lying on the floor would bounce by a tiny amount forever, because gravity gives it a small downward velocity in every step.
- **Consequence:** Momentum is conserved (tested for two circles of different mass). Bodies come to rest instead of jittering. With e = 1 and μ = 0 a bounce off a static wall is an exact mirror reflection, which exercise 3 relies on (B13). The overlap is corrected fully in one step and each pair is resolved once per step, which is enough for one projectile but would not hold a stack of boxes.

### A9. Ammunition is a set of physics parameters, nothing more

- **Decision:** Paper ball, paper plane and eraser are entries of the `AMMO` table in `apps/game/src/levels.ts`: `gravityScale`, `restitution`, `friction`, `mass`. All three are the same circle, of radius 0.3 in the default view (scaled with the view window, A19). `RigidBody.gravityScale` multiplies the world's gravity for that body in `PhysicsWorld.step`.

  | Ammunition | gravityScale | restitution | friction | mass |
  |---|---|---|---|---|
  | Papierkugel | 1 | 0.3 | 0.6 | 1 |
  | Papierflieger | 0.25 | 0.15 | 0.7 | 0.5 |
  | Radiergummi | 1 | 1 | 0 | 2 |

- **Why:** No ammunition needs its own code path. A plane that "glides" is still a body under constant acceleration, only a smaller one, so its path is still a parabola, the integrator is still exact (A5), and `Trajectory` still describes it when it is given the effective gravity g·gravityScale (`Game.effectiveGravity`).
- **Consequence:** Changing the ammunition changes the numbers of an exercise, not its mathematics: "Waagrechter Wurf" is a normal quadratic exercise with g = 9.81 / 4. Each level lists the ammunition it allows; the exercises that state g = 9.81 do not offer the plane, so the task text is always true for whatever is thrown. There is no aerodynamic lift, and the plane does not rotate physically; its sprite is only turned into the direction of flight.

### A10. Targets are sensors

- **Decision:** A `RigidBody` with `isSensor` reports overlaps as collision events but gets no collision response (`PhysicsWorld.step`). Both kinds of target are static sensor circles: the bullseye (Zielscheibe) is one of radius 0.4, and the bin (Mülleimer) has one of radius 0.3 near its bottom (both in the default view, scaled with the view window).
- **Why:** A target must notice a hit without deflecting the projectile; a throw that passes through the first bullseye on the calculated curve should stay on that curve. The bin shows why it matters: its three walls are ordinary solid line segments, and the sensor lies inside them, so the paper can reach it only by dropping in through the opening. "Only counts from above" is geometry, not a rule in code.
- **Consequence:** A hit is simply a collision event whose other body is in the game's `targets` map; the sensor is then removed from the world. Sensor events carry an impact speed of 0 and do not invalidate the analytic path.

### A11. Numerically stable quadratic roots

- **Decision:** `QuadraticFunction.roots()` does not use the textbook formula `x = (−b ± √D) / 2a` for both roots. It computes `q = −½·(b + sgn(b)·√D)` and returns `q/a` and `c/q` (`libs/math/quadratic-function.ts`).
- **Why:** When b² is much larger than 4ac, √D is almost equal to |b|, and one of the two textbook roots subtracts two nearly equal numbers. Most significant digits cancel. In q, b and sgn(b)·√D have the same sign, so nothing cancels; the second root follows from Vieta's theorem (Satz von Vieta), x₁·x₂ = c/a.
- **Consequence:** A test with `x² − 10⁸·x + 1` recovers the small root 10⁻⁸ to 15 decimals. `a = 0` falls back to the linear root, so a zero-gravity trajectory works through the same code.

### A12. Central difference for numerical derivatives

- **Decision:** `derivative` uses the symmetric difference quotient with `h = 1e-5`; `secondDerivative` uses the three-point formula with `h = 1e-4` (`libs/math/derivative.ts`).
- **Why:** The one-sided difference quotient (Differenzenquotient) from school has an error proportional to h; the symmetric one has an error proportional to h². h cannot be made arbitrarily small: the rounding error grows like ε/h (ε ≈ 2.2·10⁻¹⁶), so the best h is near ε^(1/3) ≈ 6·10⁻⁶. For the second derivative the rounding error grows like ε/h², which moves the best h to about ε^(1/4) ≈ 10⁻⁴.
- **Consequence:** `tangentAt` and `normalAt` work for any function, not only polynomials. Where an exact derivative exists it is preferred: `QuadraticFunction.derivative()` returns the exact `LinearFunction` 2a·x + b, and this is what the game uses for the flight path.

### A13. Levels are data, and each one is an exam exercise

- **Decision:** A level is a `LevelDef` object: topic, title, optional source, task text, worked solution, gravity, optional view window (A19), launcher position, allowed ammunition, initial aim, blocks (stacks of books), ramps (cardboard), bullseyes, bins and optional guides, points, markers, wind and zones. A guide is a given function drawn into the coordinate system: y = a·x² + m·x + b, where `a` is optional, or any function at all through `fn(x)`, which is how the cubics, the cost curve and the arch of categories 4 and 5 are drawn. Points are data pinned to the wall (a dot plot, a scatter plot, the pins of a histogram), drawn but not solid; markers are dashed vertical lines x = const (median, quartiles, an outlier fence); `wind` and `zones` bring chance into a level (A31). Bullseyes, bins, points, markers, guides and zones can carry `sought: true` (A33). `lockAngle` fixes the angle so that only v₀ is unknown; `lockSpeed` and `maxSpeed` do the reverse (A27). The game's own exercises are in `apps/game/src/levels.ts`; six exercises modelled on the FHNW course sheets and mock exam (own wording, original functions and points) are in `apps/game/src/levels-fhnw.ts`, each with a `source` that the menu shows; five exercises each on Kurvendiskussion, Optimierung, Wahrscheinlichkeitsrechnung and Statistik are in `levels-kurven.ts`, `levels-optimierung.ts`, `levels-wahrscheinlichkeit.ts` and `levels-statistik.ts`. `LEVELS` is built by going through the categories in order and collecting the levels whose `topic` equals the category title, own exercises first: 33 levels.
- **Why:** The numbers of an exercise (Prüfungsaufgabe) are chosen so that the paper solution is the launch angle and speed, or the function itself. Keeping the exercise, its solution and its geometry in one object makes that correspondence checkable and makes adding an exercise a matter of adding data. Geometry can be computed from the mathematics instead of typed in: the `tube()` helper in `levels-fhnw.ts` builds a tube (two walls and a closed end) around a point along a given slope, so the tube of "Scheitel und Tangente" lies exactly on the tangent.
- **Consequence:** `gravity: 0` turns the flight path into a linear function: k becomes 0 in `Trajectory.asFunction()`, the quadratic coefficient vanishes, and the same inspector that shows parabolas shows a straight line. This is how topic 1 (Lineare Funktionen) is played with the same engine as topic 2. In categories 4 and 5 the flight is still a line or a parabola; the function under discussion is a drawn guide whose special points place the targets. In categories 6 and 7 the target is placed by a probability or a statistic, and the level computes it from its data with `@arcforge/probability` and `@arcforge/statistics` instead of typing it in, so data, lesson and target cannot drift apart. The category without levels (8) appears in the menu as "bald". The 23 levels of categories 1–5 were checked in the browser by typing α and v₀ from the worked solution in Trainieren; each is hit at the first attempt. For the levels of categories 6 and 7 the tests check that the expected path starts in the launcher, passes every bullseye and bin (and, without wind, lands in the zone) and hits no block before the last target.

### A14. Hiding the curve is the learning mechanic

- **Decision:** The game knows three input modes (`Mode` in `apps/game/src/game.ts`): `free` (drag or arrow keys, live preview), `solution` (type α and v₀) and `formula` (type the coefficients of f(x)). In `solution` and `formula` the preview, the predicted hit and the inspector values are hidden while aiming, and the ammunition rests in the launcher with speed 0. The player does not pick these directly; the four support levels of the learning layer (A21) are built on them.
- **Why:** With a live preview the exercise can be solved by trial and error, which is useful for building intuition but is not what an exam asks. Hiding the curve leaves calculation as the only way to a first-attempt hit. Typing the function goes one step further: the player never states an angle or a speed, the game derives them (B9), so the function is the answer.
- **Consequence:** During a throw its curve and the inspector values are shown in every mode, and its trail stays on screen afterwards, so a miss can be looked at. `formula` rejects a curve that does not pass through the launch point, that contradicts a locked angle, that opens upwards, or that would need more than the maximum speed, with a message that says which.

### A15. DOM overlay for menu and text input, Pixi canvas for the game

- **Decision:** The playing field, the coordinate grid, the exercise panel, the inspector and all labels are drawn on the PixiJS canvas (`game.ts`). The menu (support level, categories, exercises, mastery dashboard, exam results), the learning panel below the scene with its input fields, and the navigation at the bottom left (menu, "‹ Zurück" and "Weiter ›" for the previous and next exercise) are ordinary DOM elements on top of the canvas (`Interface` in `apps/game/src/ui.ts`, styled as squared paper in `style.css`).
- **Why:** Text input, focus, tab order, scrolling and buttons are what the browser is good at; rebuilding them on a canvas would be a lot of code and worse. Everything that has to line up with world coordinates belongs on the canvas, where the Camera places it.
- **Consequence:** `Game` knows nothing about the DOM overlay. `Interface` drives it through a small surface: public state (`mode`, `phase`, `paused`, `level`, `helpUsed`), settings (`exam`, `xpMultiplier`, `revealSought` from A33), methods (`loadLevel`, `loadCustom` for exercises outside the list, `setMode`, `setAim`, `launchFromSolution`, `launchFromFunction`, and for the chance levels `simulateThrows` with `canSimulate` and `simulationResult`) and four callbacks (`onChange`, `onSolved`, `onMiss`, `onFinished`). All learning logic sits on the `Interface` side: the game reports a hit or a miss and knows nothing about lessons, mastery or exams beyond hiding the title and disabling help when `exam` is set. The game ignores keyboard input while the menu is open or an input field has the focus. The learning panel can be docked left, in the middle or right (◧ ▣ ◨) or dragged by its grip; the position is stored under `arcforge-panel-v1`. This boundary is also where an Angular shell would attach (A18).

### A16. Progress is local and small

- **Decision:** Stars and XP are computed from the number of attempts and the support level (B15). The best stars and the best XP per exercise are stored as JSON in `localStorage` under `arcforge-progress-v1`, keyed by the level title. The mastery state (A23) is stored under `arcforge-mastery-v1`, keyed by skill name. The learning profile (A32) is stored under `arcforge-profile-v1`, the position of the learning panel (A15) under `arcforge-panel-v1`.
- **Why:** Rewarding a first-attempt hit, and less support, rewards calculating over guessing. Local storage needs no account and no server.
- **Consequence:** Progress belongs to one browser. Renaming a level or a skill orphans its stored result. Stars and XP are the game layer; mastery is the measure the recommendations use.

### A17. Procedural, seeded SVG artwork

- **Decision:** The eight SVG files in `apps/game/public/assets` (classroom, floor, paper, plane, eraser, bullseye, bin, launcher) are generated by `tools/generate-art.mjs` (`npm run art`). Random detail comes from a small deterministic generator (mulberry32) with fixed seeds. `main.ts` loads them as textures, rasterised once at load time. Stacks of books and cardboard ramps are not sprites; `game.ts` draws them with Pixi graphics from the level geometry.
- **Why:** Original artwork without licensing questions, small text files that scale to any resolution, and reproducible output: running the generator again produces the same files, so they diff cleanly.
- **Consequence:** Art is changed by editing the generator, not the SVG files. The generator is a plain Node script with no dependencies and is not part of the application bundle.

### A18. Vite and plain TypeScript now, Angular later

- **Decision:** The current application shell is a single Vite app (`apps/game`, `vite.config.mjs`) written in plain TypeScript. An Angular shell with inspector panels and labs is planned, not built.
- **Why:** The first goal was a playable, testable core. A framework adds value once there are forms, panels and several views; the menu and learning panel are still manageable for plain DOM code.
- **Consequence:** Because of A2 the libraries can be moved under an Angular application unchanged, and `ui.ts` is the part a framework would replace. The import aliases are defined twice and must be kept in step: `tsconfig.json` (`paths`) for the type checker and `aliases.mjs` for Vite and Vitest.

### A19. A coordinate system per exercise

- **Decision:** A level may define a `view` (`ViewWindow`: xMin, xMax, yMin, yMax; yMin is the floor). Without one it gets `DEFAULT_VIEW`, 0…36 × 0…18. `Camera.fit` takes the view window, and `toScreen`/`toWorld` include the xMin/yMin offset (B14). In `game.ts` a size factor `k = view width / 36` scales everything whose size is a matter of presentation rather than of the exercise: the radius of ammunition and bullseyes, the bin, the pull distance of the rubber band, particles, tangent lengths, tolerances and the bounds at which a throw ends. The grid switches to steps of 1 for small windows, and the axes x = 0 and y = 0 are drawn whenever they are in view.
- **Why:** Exercises from a course sheet use small numbers and negative coordinates, such as P(−3 | 3) or a parabola through (1 | 0), (3 | 2) and (5 | −4). The alternative, rescaling every exercise into the 0…36 world, was rejected: the player should type the original numbers and see the original points on the grid, otherwise the sheet and the game are two different exercises.
- **Consequence:** Mathematics and physics are untouched; only the camera and the game's sizes know about the window. The launcher sprite has a fixed size (`poleHeight`, at most 3.47·k); when the launch point is higher above the floor than that, a stack of books is added under it automatically. Two things are deliberately not scaled: the maximum speed of 22 and the resting-speed threshold of 0.6 in the physics library, which are absolute.

### A20. The learning engine is a pure library without UI

- **Decision:** `libs/learning` holds the didactic logic as plain data types and pure functions: `Lesson`, `Step`, `checkStep`, `requiredSteps` and `keySteps` (`lesson.ts`, A32), `diagnose` (`error-classifier.ts`), `recordResult`, `recordMistake` and `dueSkills` (`mastery-tracker.ts`), `supportLevelFor` and `recommend` (`adaptive.ts`). It imports nothing, not even `@arcforge/math`. State goes in and a new state comes out; the current time is a parameter, and nothing reads the clock or touches storage. `Lesson` is generic over the skill names, and the mastery state is a record keyed by any string. The concrete skills (fourteen, two of them physics skills, A32), the lessons of the 33 exercises (`apps/game/src/lessons.ts`, `lessons-kurven.ts`, `lessons-optimierung.ts`, `lessons-wahrscheinlichkeit.ts` and `lessons-statistik.ts`, merged by level title in `lesson-index.ts`) and the random generators (`apps/game/src/generators.ts`, and the Ableitungstrainer in `derivative-trainer.ts`) belong to the game.
- **Why:** The same reasons as for math and physics (A2): the logic can be tested in Node, with a fixed clock, without a browser. Keeping skill names out of the library means new topics need new lessons, not a new engine.
- **Consequence:** The library has its own tests, and the game's tests check the lessons and levels against it, for example that every lesson's expected angle matches the slope of its expected function, that the mathematical claims of the exercises of categories 4–7 hold, that every lesson has key results in the student profile (A32), and that no sought object is drawn too early (A33). In total 460 tests in 14 files pass. The UI (`ui.ts`) only translates clicks into calls and stores the returned state. Two parts are less general than the rest: the error classifier is written for launch exercises (angle, speed, function coefficients), and its messages are German sentences inside the library. Two pieces of the originally proposed library layout do not exist as separate modules: there is no hint engine (hints are the `hint` texts of the lesson steps) and no exercise generator in the library (the generators live in the game, because they build level geometry). Four generators exist: line through two points, intersection of two lines, parabola from its vertex, and the Ableitungstrainer, which draws a random function for one of four derivative rules (Potenz- und Summenregel, Produktregel, Quotientenregel, Kettenregel) and lets the paper plane glide along the tangent in P(x₀ | f(x₀)), so that only the right f′(x₀) hits.

### A21. Support fades as mastery grows

- **Decision:** There are three support levels (`SupportLevel` in `adaptive.ts`) plus a sandbox in the UI. **Lernen** (`learn`) walks through four phases: Verstehen (given and sought), Ansatz (choose the method, with feedback on every option, then the theory), Rechnen (intermediate results checked one by one, hint and step solution available), Werfen (enter the result, live preview on). **Trainieren** (`train`) asks only for the answer, as α and v₀ or as f(x); hints come on demand, one step at a time and never with a number, and a miss is analysed immediately. **Prüfung** (`exam`) gives no help at all (A25). **Frei spielen** is simply aiming and throwing with the live preview, for breaks and for experimenting. In Lernen a "‹ Zurück" button goes one phase or one calculation step back. `supportLevelFor` maps mastery to a level: below 0.3 `learn`, below 0.75 `train`, from 0.75 `exam`.
- **Why:** Guidance helps when a method is new and gets in the way once it is known; someone who is always led never finds out whether they can do it alone. Two thresholds give three stages that match how one prepares for an exam: understand, practise, test.
- **Consequence:** The thresholds fit the scores of A23. Guided work is scored 0.25, so by guided learning alone mastery never passes 0.3; hinted training is scored 0.45, so with hints it never reaches 0.75. To move up a stage the learner has to solve something unaided. The level is a recommendation: the menu lets the player choose any of the four at any time. XP multipliers are ×1 (Lernen), ×2 (Trainieren), ×3 (Prüfung), ×1 (Frei spielen). What has to be calculated is a separate choice, the learning profile (A32).

### A22. Errors are classified by reproducing typical slips

- **Decision:** `diagnose(expected, attempt)` compares a wrong answer with the correct launch of the exercise. Each rule computes what the result would be after one typical slip and checks whether the entered value matches it: Δx and Δy swapped (the angle of 1/m), the slope entered instead of the angle, the sign reversed, the angle in radians, vx entered instead of v₀, a factor √2 from a missing or doubled 2 in a = −g / (2·vx²), a factor 2 from the wrong g. For a typed function the coefficients are judged one after the other. The result is one of four kinds: `approach` (wrong method), `calculation` (right method, slipped), `application` (no known pattern), `precision` (right, but rounded too much). If several rules fire, the most fundamental kind wins: approach before calculation before application.
- **Why:** "Wrong" does not help anyone improve, and each kind calls for a different remedy: practise choosing the method, check the working, try similar exercises, keep more decimals. Reproducing a slip is the same thing a teacher does when reading a wrong result.
- **Consequence:** A final result alone cannot always reveal the mistake. When no pattern matches, the classifier only names a direction ("too steep", "too slow") and files the miss under `application`. This is why mistakes are also recorded where their kind is certain: choosing a wrong option in the Ansatz phase counts as an `approach` mistake, and a wrong intermediate result in the Rechnen phase counts as a `calculation` mistake, once per step. "Theory misunderstood" is not a separate kind. The counts per skill and kind feed the recommendation (A24) and are never reduced.

### A23. Mastery is a moving average, and only unaided work is evidence

- **Decision:** Each skill has a mastery value between 0 and 1. A result moves it half-way towards the score of the attempt (an exponential moving average, B17). An attempt counts as unaided only in Trainieren or Prüfung, and only if no hint was taken, no guided step failed, neither the "Vorschau" trial run, "🎯 Ziel zeigen" (A33) nor "🎲 100 Würfe simulieren" (A31) was used and the worked solution (`H`) was not opened. Unaided scores are 1.0 at the first attempt, 0.6 within three, 0.35 after that, and 0 for a missed exam task. Aided scores are 0.45 in Trainieren and 0.25 in Lernen and Frei spielen. An aided result is applied only if it would raise the value.
- **Why:** The question is what the learner can do alone. A solution reached with guidance, hints or the live preview shows that the exercise was finished, not that the method is mastered, so it must not count as much; and it must not count against the learner either, because asking for help is what a learner should do. The moving average makes recent attempts count more than old ones, so the value follows the learner's current state.
- **Consequence:** An exercise that trains several skills updates all of them with the same score. Outside the exam a miss by itself changes no mastery value; it is recorded as a mistake, and the lower score follows when the exercise is finally solved. An exercise that is abandoned leaves no trace in mastery.

### A24. Spaced repetition by doubling intervals

- **Decision:** Every unaided success (score ≥ 0.6) increases the skill's streak and sets the next review to 1, 2, 4, 8, … days later. An unaided failure resets the streak and makes the skill due immediately. A skill first met with help is due after one day. `recommend` picks the weakest skill among those that are due; if none is due, the weakest skill overall, with the earlier skill of the curriculum winning a tie. It returns the skill, the support level and a reason: review due, not practised yet, the most frequent kind of mistake if it occurred at least twice, or simply "weakest skill". Two or more approach mistakes send the learner back to `learn` as long as mastery is below 0.75.
- **Why:** What is not repeated is forgotten, and repeating it just before it would be forgotten is the cheapest way to keep it. Doubling is the simplest schedule with that property and needs one counter per skill.
- **Consequence:** The menu's Mathematical Mastery box shows the value per skill, marks due skills, and offers the recommended unit with a button that opens a matching exercise in the recommended level, preferring one without three stars. The schedule has no notion of difficulty per skill and no upper limit on the interval.

### A25. The exam hides what would give the method away

- **Decision:** Prüfung draws five tasks at random from the 33 exercises plus one freshly generated exercise for each topic that has generators (Lineare Funktionen, Quadratische Funktionen, Differentialrechnung). In the student profile transfer exercises are left out of the pool (A32). Each task allows one attempt; a hit counts as an unaided success, a miss is recorded with score 0 and the exam moves on. Topic and title are replaced by "Prüfungsaufgabe" and the task number (`Game.exam`), `H`, `R` and the choice of ammunition are disabled, and the buttons for the previous and next exercise are hidden. The time per task is measured. The error analysis of every miss is shown in the evaluation at the end, not during the exam.
- **Why:** In the category list the heading already says which method to use; a title such as "Scheitelpunktform" is half the solution. Recognising the type of exercise is part of what an exam tests, so mixed topics and hidden titles are the point of the mode.
- **Consequence:** Exam results are the strongest evidence for mastery and the only place where a miss lowers it directly. A miss in a wind level with the right values is chance, not a mistake, and counts as solved (A31). Because the draw is random, an exam may contain no generated exercise, and at most three; a reload does not bring an exam back (A28); the proportions of topics are not controlled. The task text itself is unchanged, and some texts still name the method.

### A26. What a solved step shows is declared as data on the step

- **Decision:** A `Step` of a lesson (`libs/learning/lesson.ts`) can carry, besides prompt, answer, hint and solution, its `kind` and whether it is a `key` result (both A32), and: `why` (the goal of the step in plain words), `formula` (the rule that is used), `values` (a small table of the known values that go into it) and `visual`, a tagged union in world coordinates: `point`, `line`, `parabola`, `triangle` (a slope triangle between two points) or `angle` (the launch angle). In Lernen the panel shows why, rule and values for the current step, the results so far as "Bisher berechnet" chips, and the game draws the visuals of all solved steps into the scene (`Game.lessonVisuals`, `drawLessonVisuals`), the latest one emphasised.
- **Why:** A calculation step is easier to follow when its result appears in the picture: Δy and Δx as a triangle, the intersection as a point, the function found as a curve. Declaring this as data keeps the library free of rendering (A20): the lesson says what the step adds, in the coordinates of the exercise, and the game decides how to draw it. A lesson author needs no drawing code, and the tests can inspect the visuals like any other value.
- **Consequence:** The set of shapes is closed; a new kind of picture means a new variant in the union and a new case in the game's switch. The chips show intermediate results with up to four decimals instead of two, because a result rounded for display and reused by the learner would fail the tolerance of the next step (B17).

### A27. A level can fix the speed or cap it, so that only the optimum hits

- **Decision:** `LevelDef.lockSpeed` fixes v₀, leaving only the angle free, as `lockAngle` does for the angle. `LevelDef.maxSpeed` lowers the strongest possible throw for one level (never above the global 22). Dragging, arrow keys, typed values, typed functions and the preview all respect both (`Game.maxSpeed`, B9).
- **Why:** An optimisation exercise is only worth solving if a non-optimal answer fails. Without a constraint, a target can be reached by many pairs of angle and speed, so "which angle gives the largest range?" could be answered by throwing harder. In "Maximale Wurfweite" the speed is fixed and the bin stands exactly at the maximum range, so angles far from 45° fall short; the bin is forgiving, though (roughly 45° ± 9° at v₀ = 14), so this level tests the method more than the exact number. In "Sparsamster Wurf" the cap lies just above the least speed that reaches the target at all (15.49 against about 15.34), so only launches close to the optimum are possible.
- **Consequence:** The constraint is part of the exercise text and is enforced by the engine, not by a special rule for scoring. Because a target and a cap have a width, "only the optimum" means a narrow band around it, not a single value. A typed function whose required speed differs from a fixed speed by more than 0.5 % is rejected with a message.

### A28. The address bar holds the current place, except in an exam

- **Decision:** `Interface.writeUrl` keeps the state in the query string with `history.replaceState`: `mode` (learn, train, exam, free), `profile` (student, expert; A32), `level` (a slug of the level title, or `zufall-<topic>` for a random exercise), in Lernen `phase` and, while calculating, `step`; in Trainieren `input=formula` when the function is typed; and `topic` while the menu is open. `restoreFromUrl` reads it on start. A random exercise is restored as a new exercise of the same topic, not the same numbers. An exam is never restored: a link with `mode=exam` opens the menu.
- **Why:** A reload, a bookmark or a link sent to someone should land in the same spot, and a lesson of ten steps should not start over because the tab was refreshed. For the exam the opposite holds: one attempt per task is the rule (A25), and restoring a task after a reload would make a reload a way to retry it.
- **Consequence:** Slugs are derived from the German titles, so renaming a level breaks old links, as it orphans stored progress (A16). `replaceState` adds no history entries, so the browser's back button leaves the game instead of stepping through exercises; the "‹ Zurück" buttons do that. A link into the middle of a lesson treats the earlier steps as done.

### A29. Releases are built and tested by the pipeline

- **Decision:** `.github/workflows/pages.yml` runs on every push to `main` and on manual start: `npm ci`, `npm test`, `npm run build` (type check, then Vite), then deploys `dist/` to GitHub Pages. Only one deployment runs at a time. Vite is configured with `base: './'`, so all asset paths are relative.
- **Why:** A failing test or type error stops the release, so a broken build is never published. Relative paths make the same build work under `/<repository>/` on GitHub Pages and from any other folder.
- **Consequence:** The repository needs a one-time setting, Settings → Pages → Source: "GitHub Actions". The game is a static site with no server; all state is in the browser (A16, A28).

### A30. Current limitations

Known and accepted for now:

- Everything except the projectile is static: the floor, stacks of books, ramps, bin walls and targets. Nothing topples or breaks.
- Boxes are axis-aligned. Bodies have no rotation and no angular velocity.
- The narrow phase needs a circle on at least one side. Box–box, box–segment and segment–segment pairs are not detected.
- The broad phase tests every pair, which is n² in the number of bodies.
- There is no continuous collision detection (see A6).
- Overlap is corrected fully and each pair is resolved once per step, with no iteration over contacts.
- The predicted first hit in the inspector intersects the centre line of the flight with the obstacle and ignores the radius of the ammunition, so the real contact happens slightly earlier.
- The analytic preview does not know about bounces.
- Particles are cosmetic: a simple semi-implicit Euler step with unseeded random numbers, outside the physics world (`libs/renderer/pixi/particles.ts`).
- The tests cover `libs/math`, `libs/statistics`, `libs/probability`, `libs/physics`, `libs/learning`, the lessons and levels of the game, the profiles (A32), the visibility rules (A33), the chance model and the Ableitungstrainer. The game loop, the input handling and the DOM interface have no automated tests.
- Random exercises exist for four kinds only (line through two points, intersection of two lines, parabola from its vertex, the Ableitungstrainer). The generators and the exam draw use the unseeded `Math.random`; only the wind is seeded.
- There are no exercises yet for category 8, nor for Funktionsscharen and Ortskurven. Automatic curve analysis and gradient-descent auto-aim (phases 04 and 05) are not built; the exercises in categories 4 and 5 are solved by hand.
- Wind is horizontal and constant during a throw; there is no drag and no gust that changes during a flight. The landing distribution (B22) assumes that nothing is in the way, which the tests check for the zone level.
- "🎲 100 Würfe simulieren" sits in the form where α and v₀ are typed, so it is offered only in the expert profile. In the student profile, Lernen still mentions it in the phase Werfen, but no button is shown.
- Mistake counts are never reduced, so an early run of approach mistakes keeps recommending guided learning until mastery reaches 0.75.
- `libs/ai` is empty.

### A31. Probability is its own engine, separate from statistics

- **Decision:** `libs/probability` (`distributions.ts`, alias `@arcforge/probability`) holds counting (factorial, binomial coefficient, permutations, variations, combinations), Laplace probability, expected value, variance and σ of a discrete random variable, the binomial distribution, the normal distribution (density, distribution function via `erf`/`erfc`, quantile) and reproducible randomness (`mulberry32`, `sampleNormal` by Box–Muller). `libs/statistics` (`descriptive.ts`, `regression.ts`, alias `@arcforge/statistics`) describes data: mean, quantiles by the n·p rule of the FHNW course, quartiles, IQR, outlier fences, boxplot, variances, frequency table, mode, covariance, correlation, least-squares line and R². Both are pure functions on plain numbers and import nothing. The game joins them with the physics in `apps/game/src/chance.ts`, which has no PixiJS: a `Wind` W ~ N(μ, σ²) is drawn once per throw from a generator seeded by the level and applied as `RigidBody.acceleration` until the first impact; a `Zone` is a stretch of the floor; `touchdownX` computes the exact first floor contact from the state before the physics step; `landingDistribution` and `zoneProbability` give the theory, `simulateLandings` the Monte-Carlo counterpart behind "🎲 100 Würfe simulieren".
- **Why:** Statistics describes data that exist, probability models data that do not exist yet; the course treats them as separate chapters, and the code keeps the same line. The two even have different variances on purpose: `sampleVariance` divides a sum of squares of data by n − 1, `distributionVariance` weights the squared deviations of the values of a random variable by their probabilities. The game also uses them differently: statistics only builds levels (the target positions are computed from the data), while probability runs during play (wind, simulation). A seeded generator, not `Math.random`, makes a "random" throw reproducible: a restart replays the same gusts, and a test of a simulation never flickers.
- **Consequence:** The wind is a constant acceleration during a throw, so the integrator stays exact (A5), and the landing point X = x₀ + vx·T + ½·W·T² is linear in W and therefore normally distributed (B22). Theory, physics and simulation check each other: the tests require the physics engine to land where the formula says, with and without wind, and a seeded simulation of 4000 throws to hit the zone at the computed rate. With wind even the correct launch misses with probability 1 − P; such a miss, recognised when the error classifier finds nothing but rounding, is reported as "Pech mit dem Wind", records no mistake and counts as solved in an exam. The previewed curve is always the throw without wind. The libraries are larger than the levels need (all counting formulas, erfc with full relative accuracy in the tail), so new exercises need data, not new engine code.

### A32. The learning profile is independent of the support level

- **Decision:** Besides the support level (A21) the player chooses a profile (`Profile` in `apps/game/src/profile.ts`): `student` (the default) or `expert`. In `libs/learning/lesson.ts` every `Step` has a `kind`, `'math'` (default) for curriculum mathematics or `'physics'` for what only operates the simulation (vx, v₀, g, the launch angle when the exercise does not ask for it), and can be marked as a `key` result (Zielgrösse); `requiredSteps(lesson, profile)` returns the steps a profile has to calculate, and `keySteps(lesson)` the marked math steps, or the last math step if none is marked. `Lesson.transfer` marks exercises outside the exam curriculum (today the reflection at a wall). The game derives the rest: `lessonForProfile` drops physics steps and the physics skills (`PHYSICS_SKILLS`: *Wurfparabel (α, v₀)*, *Spiegelung*), `profileSkills` gives the skills of the mastery board, `inExam` keeps transfer exercises out of student exams. In the student profile Trainieren and Prüfung ask for the key results; "Prüfen und werfen" checks them with `checkStep` and, if all are right, throws the launch of the worked solution (`lesson.expected`). Wrong key results mean no throw: the attempt counts, a calculation mistake is recorded, and in an exam the task is missed. In Lernen the physics steps are left out, and in the phase Werfen the curve already shows the derived throw. The expert profile is the full exercise as before: α and v₀, or f(x). The profile is stored under `arcforge-profile-v1` and written to the URL as `profile` (A28).
- **Why:** The exam of the module asks for the mathematics, not for the launch physics of a game. When a statistics exercise also demands vx and v₀, it measures two things at once, and a learner who knows the median but not the throw formula looks weak in statistics. Values the game derives are no evidence of competence, so the physics skills are not measured in the student profile. How much help someone gets and what they have to calculate are different questions; folding them into one scale would force a learner who wants exam practice without physics to take the guided mode as well, or the other way round.
- **Consequence:** Four support levels times two profiles give eight combinations from the same lesson data; no lesson exists twice. Every lesson author has to classify the steps; the tests require, for every hand-made lesson and for samples of every generator, that the student version contains no physics step and no physics skill and, except for transfer exercises, has at least one key result. The error classifier still works on α and v₀ (A22), so it only has something to analyse in the expert profile: in the student profile the throw always uses the launch of the worked solution, and a wrong key result is filed as a calculation mistake without a more specific diagnosis.

### A33. Given and sought: visibility is a pure function

- **Decision:** Every world object of a level is *given* by default: it is stated in the task, or it is data or a drawn diagram, and it is always drawn. An object whose position is a calculated result, such as a bullseye in a vertex or a bin at the mean, carries `sought: true`; this works for bullseyes, bins, points, markers, guides and zones. `apps/game/src/visibility.ts` decides what may be drawn, without PixiJS: `soughtVisible({ mode, phase, revealed, solved })` is the rule table (`free` always; `learn` from phase 3, Werfen, `LEARN_REVEAL_PHASE`; `train` only after "🎯 Ziel zeigen"; `exam` never; anything once solved), `isShown`, `visibleObjects` and `hasSought` apply it to a level. `Interface.applyVisibility` computes the flag and sets `Game.revealSought`; the game only asks `shown(object)` when drawing, and draws a target once it has been hit. A hidden target stays in the physics world, so a hit still counts. "🎯 Ziel zeigen" is offered only when the level has something sought, and sets the help flag. Lernen without a lesson behaves like Trainieren.
- **Why:** The picture must not be the solution. A bullseye drawn on the vertex of a parabola, or a bin standing at x̄, lets the player read the answer off the grid instead of calculating it. How much may be seen depends on the support level, as everything else about help does (A21), and it is the same rule for every level, so it belongs in one function of four values rather than in the drawing code of each object. A pure function can be tested against every level without a browser.
- **Consequence:** The tests check the rule table, that for every level no sought object is drawn before it may be and every given object always is, that exactly the expected levels and random exercises have sought objects, and that the task text does not leak them: no key result appears among the given numbers (with a short, checked list of genuine coincidences), and no sought target is written as a point (x | y) in the task. A forgotten flag shows a target too early, and the list of expected levels in the tests is what catches it. The `G` overlay "👁 Gesucht" is something else: it marks what the exercise asks for, never where the answer is.

---

## Part B — Formula reference

Notation: `·` is multiplication, `√` the square root, `sgn` the sign, `clamp(v, lo, hi)` limits v to [lo, hi]. Vectors are written as plain letters such as `p`, `v`, `n`; `a·b` between vectors is the dot product (Skalarprodukt) and `|a|` the length.

### B1. Vectors — `libs/math/vector.ts`

```text
a + b      = (a.x + b.x, a.y + b.y)
a − b      = (a.x − b.x, a.y − b.y)
s·a        = (s·a.x, s·a.y)
a·b        = a.x·b.x + a.y·b.y            dot product
|a|        = √(a.x² + a.y²)               length
dist(a,b)  = |a − b|                      distance of two points
â          = a / |a|                      unit vector (zero vector if |a| ≈ 0)
deg        = rad·180/π      rad = deg·π/180
```

### B2. Linear function (Lineare Funktion) — `libs/math/linear-function.ts`

```text
f(x) = m·x + b                 m: slope (Steigung), b: y-intercept (y-Achsenabschnitt)
```

```text
m = (y2 − y1) / (x2 − x1)      two-point form: slope through P1 and P2
b = y1 − m·x1                  ... and its intercept          (fromPoints)
```

```text
y − y0 = m·(x − x0)            point-slope form
⇒ b = y0 − m·x0                                               (fromPointSlope)
```

```text
x = −b / m                     root (Nullstelle); none if m = 0   (root)
α = arctan(m)                  slope angle (Steigungswinkel), radians  (angle)
```

### B3. Quadratic function (Quadratische Funktion) — `libs/math/quadratic-function.ts`

```text
f(x) = a·x² + b·x + c          standard form
f(x) = (a·x + b)·x + c         how it is evaluated (Horner's scheme)
```

```text
f(x) = a·(x − xs)² + ys        vertex form (Scheitelpunktform), expanded to
b = −2·a·xs                    standard form
c = a·xs² + ys                                                (fromVertex)
```

```text
f'(x) = 2a·x + b               derivative, itself a linear function  (derivative)
D = b² − 4ac                   discriminant: D > 0 two roots, D = 0 one, D < 0 none
```

Roots (Nullstellen), in the numerically stable form (see A11):

```text
a = 0:   x = −c / b                         linear case
D = 0:   x = −b / 2a                        double root
D > 0:   q  = −½·(b + sgn(b)·√D)            sgn(0) counts as +1
         x1 = q / a
         x2 = c / q                         from Vieta: x1·x2 = c/a
```

```text
xs = −b / 2a                   vertex (Scheitelpunkt): where f'(x) = 0
ys = f(xs)                     none if a = 0                  (vertex)
```

### B4. Numerical derivatives — `libs/math/derivative.ts`

```text
f'(x)  ≈ ( f(x + h) − f(x − h) ) / 2h              central difference quotient, h = 1e-5
f''(x) ≈ ( f(x + h) − 2·f(x) + f(x − h) ) / h²     second derivative (curvature), h = 1e-4
```

### B5. Tangent and normal — `libs/math/tangent.ts`

```text
t(x) = f'(x0)·(x − x0) + f(x0)         tangent (Tangente) at x0: direction of flight there
n(x) = −1/f'(x0)·(x − x0) + f(x0)      normal (Normale): perpendicular to the tangent;
                                       none if |f'(x0)| < 1e-12
```

Both use the numerical f' from B4 and the point-slope form from B2.

### B6. Intersections and root finding — `libs/math/intersection.ts`

Two lines f(x) = m1·x + b1 and g(x) = m2·x + b2 (Schnittpunkt zweier Geraden):

```text
m1·x + b1 = m2·x + b2
x = (b2 − b1) / (m1 − m2)      none if m1 = m2 (parallel)
y = f(x)
```

Line y = m·x + n and parabola y = a·x² + b·x + c:

```text
a·x² + (b − m)·x + (c − n) = 0         solve with the roots from B3
y = m·x + n                            for each solution x
```

Bisection, for any continuous f with a sign change in [lo, hi] (intermediate value theorem, Zwischenwertsatz):

```text
requires f(lo)·f(hi) ≤ 0
repeat while hi − lo > tolerance (1e-9):
    mid = (lo + hi) / 2
    if f(lo)·f(mid) < 0:  hi = mid   else  lo = mid
result = (lo + hi) / 2
```

### B7. Gravity — `libs/physics/gravity.ts`, `libs/physics/world.ts`

```text
g = 9.81                       gravitational acceleration (Erdbeschleunigung)
a = (0, −g)                    as a vector; y points up
a_body = gravityScale·a        per body: 1 for paper ball and eraser, 0.25 for the paper plane
```

The game passes the same effective value to the analytic trajectory (`Game.effectiveGravity`):

```text
g_eff = g_level · gravityScale
```

### B8. Projectile motion — `libs/physics/trajectory.ts`

Launch from (x0, y0) with speed v0 at angle α, measured from the positive x-axis; g is the effective gravity from B7:

```text
vx = v0·cos(α)                 initial velocity components
vy = v0·sin(α)
```

As functions of time:

```text
x(t)  = x0 + vx·t                      positionAt
y(t)  = y0 + vy·t − ½·g·t²
vx(t) = vx                             velocityAt: only the vertical part changes
vy(t) = vy − g·t
```

Eliminating time. Solve x(t) for t and substitute into y(t):

```text
t = (x − x0) / vx                      timeAtX
m = vy / vx = tan(α)
k = g / (2·vx²)

y(x) = y0 + m·(x − x0) − k·(x − x0)²
```

Expanded to f(x) = a·x² + b·x + c, exactly as returned by `asFunction()`:

```text
a = −k
b = m + 2·k·x0
c = y0 − m·x0 − k·x0²
```

With g = 0, k = 0 and the path is the line y = m·x + (y0 − m·x0). The form exists only if |vx| > 1e-6; a vertical throw is not a function of x.

```text
t_apex = vy / g                        apex: where vy(t) = 0
apex   = ( x(t_apex), y(t_apex) )      equals the vertex of f; none if g ≤ 0 or vy ≤ 0
```

```text
f(x) − y_ground = 0                    landing point (landingX): of the roots ahead of the
                                       launch point, the one nearest to it
```

### B9. Launching — `apps/game/src/game.ts`

Free aiming (input mode `free`), dragging (pointer handler in `bindInput`). The ammunition is pulled back like a rubber band, so the throw goes the opposite way:

```text
k    = (xMax − xMin) / 36                      size factor of the level's view window (A19)
pull = pointer − launcher                      in world coordinates
α    = atan2(−pull.y, −pull.x)                 unless the angle is locked
v0   = clamp(|pull|, 0, 2.4·k) / (2.4·k) · vmax   2.4·k = maximum pull
vmax = min(level.maxSpeed, 22)                 22 if the level sets no cap
v0   = level.lockSpeed                         if the level fixes the speed
```

Free aiming, arrow keys (`nudgeAim`): α changes by 0.1° and v0 by 0.05 per key press, ten times as much with Shift; α is kept within ±89° and v0 within [1, vmax].

Free aiming, typed values (`Game.setAim`): while the live preview is on (Frei spielen and the last phase of Lernen), α and v0 typed into the panel move the aim at once, v0 limited to vmax; values that cannot be thrown are ignored, and locked values stay locked.

Typed solution (input mode `solution`, `launchFromSolution`): α in degrees and v0 are taken as typed, with |α| < 90° and 0 < v0 ≤ vmax; a locked speed replaces the typed one.

Typed function (input mode `formula`, `Game.launchFromFunction`). The player types f(x) = a·x² + b·x + c, and the launch follows from the function alone. This is B8 read backwards:

```text
|f(x0) − y0| ≤ max(0.01, 0.05·k)       the curve must pass through the launch point A(x0 | y0)
s  = f'(x0) = 2a·x0 + b                launch slope
α  = arctan(s)                         must be within 0.5° of a locked angle
vx = √( g / (−2a) )                    from a = −g / (2·vx²); needs a < 0
v0 = vx / cos(α) = vx·√(1 + s²)        must not exceed vmax, and must be within 0.5 % of a locked speed
```

Without gravity (g = 0) the typed function is the line f(x) = m·x + b: a must be 0, the angle is arctan(m), and the speed is the level's default, because a straight path does not depend on it.

### B10. Integrator — `libs/physics/rigid-body.ts`

```text
invMass = 1/m      (0 for static bodies)

x ← x + v·dt + ½·a·dt²         exact for constant acceleration a
v ← v + a·dt
```

Static bodies are not integrated.

### B11. Simulation step — `libs/physics/world.ts`, `apps/game/src/game.ts`

```text
step(dt):
    integrate every body with a = gravityScale·(0, −g)          (B7, B10)
    for every pair (i, j), i < j, not both static:
        contact = detectCollision(a, b)                         (B12)
        if contact:
            if a or b is a sensor:  report it, impact speed 0
            else:                   resolveCollision(contact)   (B13)
```

Fixed timestep with an accumulator (`Game.frame`):

```text
h = 1/240 s
accumulator ← accumulator + min(frame time, 0.05 s)
while accumulator ≥ h:
    world.step(h)
    accumulator ← accumulator − h
```

### B12. Collision tests — `libs/physics/collision.ts`

Every test returns a unit normal n pointing from body b towards body a, the overlap depth, and the contact point.

Circle against circle (centres pa, pb, radii ra, rb):

```text
d     = pa − pb
hit   ⇔ |d| < ra + rb
n     = d / |d|                        (0, 1) if the centres coincide
depth = ra + rb − |d|
point = pb + rb·n
```

Circle against axis-aligned box (box centre c, width w, height h), by clamping:

```text
local   = pc − c                                   circle centre in box coordinates
closest = ( clamp(local.x, −w/2, w/2),
            clamp(local.y, −h/2, h/2) )            nearest point of the box
d       = local − closest
hit     ⇔ |d| < r
n       = d / |d|
depth   = r − |d|
point   = c + closest
```

If the circle's centre is inside the box (|d| ≈ 0), it leaves through the nearest face:

```text
dx = w/2 − |local.x|,   dy = h/2 − |local.y|
dx < dy:  n = (±1, 0),  depth = dx + r      sign of local.x
else:     n = (0, ±1),  depth = dy + r      sign of local.y
```

Circle against line segment from A to B, by projection:

```text
AB      = B − A
t       = clamp( ((pc − A)·AB) / (AB·AB), 0, 1 )   position of the foot point on the segment;
                                                   t = 0 if the segment has length 0 (a point)
closest = A + t·AB
d       = pc − closest
hit     ⇔ |d| < r
n       = d / |d|                                  if the centre lies exactly on the segment:
                                                   (−AB.y, AB.x)/|AB|, or (0, 1) for a point
depth   = r − |d|
point   = closest
```

### B13. Collision response — `libs/physics/collision.ts`

With `W = 1/ma + 1/mb` (sum of inverse masses; nothing happens if W = 0):

Position correction, weighted by inverse mass:

```text
corr = n·depth / W
pa ← pa + corr·(1/ma)
pb ← pb − corr·(1/mb)
```

Normal impulse:

```text
vn = (va − vb)·n                       relative velocity along the normal
vn ≥ 0:  already separating, stop
e  = 0                 if −vn < 0.6 (resting contact)
e  = max(ea, eb)       otherwise       restitution (Stosszahl): 1 elastic, 0 sticks
j  = −(1 + e)·vn / W
va ← va + n·j·(1/ma)
vb ← vb − n·j·(1/mb)
```

Coulomb friction, using the velocities after the normal impulse:

```text
t  = (−n.y, n.x)                       tangent of the contact
vt = (va − vb)·t                       sliding speed
μ  = √(μa·μb)
jt = clamp( −vt / W, −μ·j, μ·j )       friction can never exceed μ·j
va ← va + t·jt·(1/ma)
vb ← vb − t·jt·(1/mb)
```

The function returns the impact speed −vn. Defaults per body: mass 1, restitution 0.3, friction 0.4, gravityScale 1.

Special case used by the exercise "Spiegelung" (the eraser: e = 1, μ = 0, against a static wall). The formulas above reduce to the law of reflection (Einfallswinkel = Ausfallswinkel):

```text
v' = v − 2·(v·n)·n                     the normal component is reversed, the tangential kept
```

Against a vertical wall this turns a path of slope m into one of slope −m, which is why aiming at the mirror image B′ hits B. The centre of the eraser turns around one radius (0.3 there) before the wall's face.

### B14. Camera transform — `libs/renderer/pixi/camera.ts`

World (grid units, y up) to screen (pixels, y down), and back. The view window of the level is x from xMin to xMax and y from yMin (the floor) to yMax:

```text
sx =  scale·(x − xMin) + offsetX  (+ shake.x)          toScreen
sy = −scale·(y − yMin) + groundY  (+ shake.y)

x = (sx − offsetX) / scale + xMin                      toWorld (ignores shake)
y = (groundY − sy) / scale + yMin
```

Fitting the view window into a viewport of w × h pixels with a ground band of g pixels below it (`fit`):

```text
W = xMax − xMin,   H = yMax − yMin
scale   = min( w / W, (h − g) / H )            pixels per unit
offsetX = (w − W·scale) / 2                    centred horizontally
groundY = h − g                                screen y of the floor, y = yMin
```

The default view is 0…36 × 0…18; the game uses a ground band of 96 pixels.

Sizes that follow the view window (`apps/game/src/game.ts`):

```text
k = (xMax − xMin) / 36                         size factor; 1 in the default view

radius of the ammunition   0.3·k
radius of a bullseye       0.4·k
bin                        height 1.6·k, opening 2·0.75·k, bottom 2·0.5·k
launcher height            min( y0 − yMin, 3.47·k );  the rest is a stack of books
grid step                  1 if k < 0.5, else 2
```

### B15. Inspector and scoring — `apps/game/src/game.ts`, `apps/game/src/ui.ts`

Given functions of an exercise (guides) are drawn as y = a·x² + m·x + b, with a = 0 for a line.

What the inspector shows (`drawMathOverlay`), all taken from the functions above:

```text
f(x)                   the trajectory as a function                       (B8)
f'(x) = 2a·x + b       its exact derivative                               (B3)
f'(x0)                 launch slope; drawn as the tangent at the launch point
S(xs | ys)             vertex, if it lies ahead of the launch point       (B3)
N(x | 0)               root (Nullstelle), if the floor is y = 0; otherwise L(x | yMin),
                       the landing point: the root of f(x) − yMin ahead of the launch point (B8).
                       The preview curve ends there.
```

Predicted first intersection with an obstacle (`predictFirstHit`), while aiming with the live preview. Every candidate is an intersection of the parabola with a line; the nearest one ahead of the launch point (by more than 0.05·k) is shown as P:

```text
top / bottom face of a box:   y = const            line–parabola intersection (B6) with m = 0,
                                                   kept if x lies within the box
side face of a box:           x = const            evaluate f(x), kept if y lies within the box
ramp or bin wall:             line through its     line–parabola intersection (B6),
                              two end points (B2)  kept if x lies within the segment
vertical segment:             x = const            evaluate f(x), kept if y lies within the segment
```

In flight, from the simulated velocity of the projectile:

```text
f'(x) = vy / vx                slope of the path = direction of the velocity
angle = arctan(vy / vx)
```

The tangent is drawn through the projectile along v / |v|.

Scoring (`starsFor`, `Game.xpMultiplier`; set, stored and summed in `ui.ts`):

```text
stars = 3   if solved at the first attempt
        2   if solved within three attempts
        1   otherwise
XP    = stars · 10 · multiplier        multiplier: Lernen 1, Trainieren 2, Prüfung 3, Frei spielen 1
```

Per exercise the best stars and the best XP are kept; the menu shows their totals. The maximum is 90 XP per exercise.

### B16. Plotting and particles — `libs/renderer/pixi/draw.ts`, `particles.ts`

```text
segments = max(1, ⌈ |x_end − x_start| / 0.15 ⌉)    a curve is drawn as short straight pieces,
                                                   one per 0.15 units of x
```

```text
vy ← vy − g·dt                 particles: semi-implicit Euler, cosmetic only
p  ← p + v·dt
```

### B17. Learning engine — `libs/learning`, scores in `apps/game/src/ui.ts`

Checking an intermediate result (`checkStep` in `lesson.ts`):

```text
tolerance = step.tolerance, or by default max(0.01, 0.5 % of |answer|)
correct   ⇔ |value − answer| ≤ tolerance
```

Error classification (`diagnose` in `error-classifier.ts`). With the expected angle α (degrees), m = tan α, the expected speed v0 and the entered values α', v':

```text
α' accepted as right      |α' − α| ≤ 0.35°
α' ≈ arctan(1/m)          Δx and Δy swapped                    approach
α' ≈ m  or  α' ≈ 100·m    slope entered instead of the angle   approach
α' ≈ −α                   sign error                           calculation
α' ≈ α·π/180              angle in radians                     calculation
otherwise                 too steep / too flat                 application

v' accepted as right      |v' − v0| ≤ 0.6 % of v0
v' ≈ v0·cos α             vx entered instead of v0             approach
v' ≈ v0·√2 or v0/√2       factor 2 in a = −g/(2·vx²)           calculation
v' ≈ 2·v0 or v0/2         wrong g (a quarter for the plane)    calculation
otherwise                 too fast / too slow                  application

nothing found             right, but rounded too much          precision
```

A typed line is judged by its slope first (reciprocal, sign, too steep or flat), then its intercept; a typed parabola by a, then b, then c.

Mastery (`recordResult` in `mastery-tracker.ts`), for every skill of the exercise:

```text
mastery ← mastery + ½·(score − mastery)        exponential moving average;
                                               an aided result is applied only if score > mastery
```

Scores (`onSolved` and `onMiss` in `ui.ts`):

```text
unaided (Trainieren or Prüfung, no hint, no solution shown):
    1.0     solved at the first attempt
    0.6     solved within three attempts
    0.35    solved later
    0       missed exam task
aided:
    0.45    Trainieren with help
    0.25    Lernen and Frei spielen
```

Spaced repetition (`recordResult`), for unaided results only:

```text
score ≥ 0.6:   streak ← streak + 1
               due = now + 2^(streak − 1) days         1, 2, 4, 8, … days
score < 0.6:   streak ← 0,  due = now
```

A skill first practised with help gets due = now + 1 day.

Support level (`supportLevelFor` in `adaptive.ts`):

```text
mastery < 0.3            learn    (Lernen)
0.3 ≤ mastery < 0.75     train    (Trainieren)
mastery ≥ 0.75           exam     (Prüfung)
```

`recommend` overrides this with `learn` if the skill has at least two approach mistakes and mastery < 0.75.

### B18. Mathematics of the Optimierung exercises — `apps/game/src/levels-optimierung.ts`

The exercises are solved by hand; the code holds only the functions that are drawn and the constants that place targets and limits.

```text
G(x) = E(x) − K(x) = −0.01x³ + 0.12x² + 0.6x − 2      profit, drawn as a guide (Gewinnmaximum)
K(x) = 0.1x³ − 0.6x² + 1.5x + 3.2,  k(x) = K(x) / x    total and unit cost (Betriebsoptimum)
p(x) = 12 − (x − 20)² / 9                              the arch (Grösstes Plakat)
```

Range of a throw that lands at launch height, and its maximum (Maximale Wurfweite, v0 fixed at 14):

```text
R(α)  = v0²·sin(2α) / g
R_max = v0² / g              at α = 45°; the bin stands at x0 + R_max
```

Speed needed to pass through a point d to the right and h above the launch point with launch slope m (Sparsamster Wurf, d = 12, h = 9):

```text
v0²(m) = g·d²·(1 + m²) / (2·(d·m − h))
minimum at m = 2:   v0 = √(24·g) ≈ 15.34;   the level's cap is that value + 0.15, rounded to 15.49
```

### B19. Ableitungstrainer — `apps/game/src/derivative-trainer.ts`

A random function f is drawn on the board; the paper plane (g = 0) starts on the curve in P(x0 | f(x0)) and flies along the tangent.

```text
(a·xⁿ)′ = a·n·xⁿ⁻¹                     Potenzregel; sums are derived term by term
(u·v)′  = u′·v + u·v′                   Produktregel
(u / v)′ = (u′·v − u·v′) / v²           Quotientenregel
f(x) = h(g(x))  →  f′(x) = h′(g(x))·g′(x)   Kettenregel

t(x) = f′(x0)·(x − x0) + f(x0)          the flight path
α    = arctan f′(x0)                    launch angle (a physics step)
dx   = min(5, 4.5 / |f′(x0)|)           the bullseye sits on t at x0 + dx
```

### B20. Statistics — `libs/statistics/descriptive.ts`, `regression.ts`

```text
x̄   = (1/n)·Σ xi                                  mean
x_p: sort x(1) ≤ … ≤ x(n), k = n·p                 quantile, n·p rule of the FHNW course
     k integer:   x_p = (x(k) + x(k+1)) / 2
     otherwise:   x_p = x(⌈k⌉)
x̃   = x_0.5,  Q1 = x_0.25,  Q3 = x_0.75            median and quartiles
IQR = Q3 − Q1,  R = x_max − x_min                  interquartile range, range
fences: Q1 − c·IQR,  Q3 + c·IQR                    c = 1.5 (outliers), 3 (strong outliers)
s²  = Σ (xi − x̄)² / (n − 1)                        sample variance, s = √s²
σ²  = Σ (xi − μ)² / n                              population variance
v   = s / x̄                                        coefficient of variation
fj = hj / n,  Hj = h1 + … + hj,  Fj = Hj / n       frequency table
```

```text
s_xy = Σ (xi − x̄)(yi − ȳ) / (n − 1)                sample covariance
r    = Σ (xi − x̄)(yi − ȳ) / √( Σ (xi − x̄)² · Σ (yi − ȳ)² )     Pearson correlation
b    = Σ (xi − x̄)(yi − ȳ) / Σ (xi − x̄)²            least-squares line ŷ = a + b·x
a    = ȳ − b·x̄
R²   = 1 − Σ (yi − ŷi)² / Σ (yi − ȳ)²  = r²         coefficient of determination
```

Placing a throw through two points (`throughTwo`, `speedOf` in `apps/game/src/levels-statistik.ts`), with u = x − x0:

```text
y = y0 + m·u − k·u²                    through (x1 | y1) and (x2 | y2): two linear equations for m and k
v0 = √( g·(1 + m²) / (2k) )            from k = g·(1 + m²) / (2·v0²), as in B8
```

### B21. Probability — `libs/probability/distributions.ts`

```text
n! ,   C(n, k) = n! / (k!·(n − k)!)                 computed as a product of fractions, no n!
permutations n!,  with repetition n! / (k1!·k2!·…)
variations n! / (n − k)!,  with repetition nᵏ
combinations C(n, k),  with repetition C(n + k − 1, k)
P(A) = |A| / |Ω|                                    Laplace
```

```text
E(X)   = Σ xi·pi                                    expected value
Var(X) = Σ (xi − μ)²·pi,   σ = √Var(X)
P(X = k) = C(n, k)·pᵏ·(1 − p)ⁿ⁻ᵏ                    binomial B(n, p)
P(X ≤ k) = Σ_{i ≤ k} P(X = i),   E(X) = n·p,   σ = √(n·p·(1 − p))
```

```text
φ(x) = 1/(σ·√(2π)) · e^( −(x − μ)² / (2σ²) )        normal density
Φ(x) = ½·erfc( −z / √2 ),   z = (x − μ) / σ          distribution function
erf:  series 2/√π·e^(−x²)·Σ 2ⁿ·x^(2n+1) / (1·3·…·(2n+1))   for |x| < 2.5
erfc: Laplace's continued fraction (modified Lentz)       for x ≥ 2.5
P(a ≤ X ≤ b) = Φ(b) − Φ(a)
quantile: Acklam's rational approximation, then two Newton steps on Φ(z) − p = 0
```

```text
mulberry32(seed)                                    seeded uniform numbers in [0, 1)
z = √(−2·ln u1) · cos(2π·u2)  ~ N(0, 1)             Box–Muller, u1 ∈ (0, 1]
```

### B22. Wind and landing zones — `apps/game/src/chance.ts`

```text
W = μ + σ·Z,   Z ~ N(0, 1)                         one gust per throw, horizontal acceleration
a_body = gravityScale·(0, −g) + (W, 0)             until the first impact (B7, B10)
```

Exact first floor contact, from the state before the physics step (`touchdownX`):

```text
y0 + vy·t + ½·ay·t² = y_floor                      smallest t ≥ 0
x  = x0 + vx·t + ½·ax·t²
```

Landing point as a random variable (`landingDistribution`). The wind acts only horizontally, so the flight time T does not depend on it:

```text
y0 + vy·T − ½·g·T² = y_floor
X    = x0 + vx·T + ½·W·T²                          linear in W, hence normal
E(X) = x0 + vx·T + ½·μ·T²,   σ_X = ½·σ·T²
P(in a zone) = Σ ( Φ(z2) − Φ(z1) )                 over the zones (zoneProbability)
```

The simulation (`simulateLandings`) throws n times with its own seeded stream and counts the hit rate = hits / n; the scene draws the landing points as a histogram with the curve n·w·φ(x) for bars of width w = 0.25·k.

### B23. Planned formulas (not yet implemented)

None of the following exists in the code. They are the intended content of phases 4 and 5.

```text
θ = (α, v0)                                    the parameters to optimise

L(θ) = (x_hit(θ) − x_target)² + (y_hit(θ) − y_target)²
                                               loss of a throw: squared miss distance

θ ← θ − η·∇L(θ)                                gradient descent update, learning rate η

∂L/∂θi ≈ ( L(θ + h·ei) − L(θ − h·ei) ) / 2h    gradient by central differences (as in B4)
```
