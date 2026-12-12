# ArcForge architecture

This document has two parts:

- **Part A** records the architecture decisions and why they were made.
- **Part B** is a reference of every formula the code uses, with the file it lives in.

German school terms are given in parentheses where the code or the game uses them.

Paths are relative to the repository root. The libraries are imported through the aliases `@arcforge/math` (`libs/math`), `@arcforge/physics` (`libs/physics`) and `@arcforge/renderer` (`libs/renderer/pixi`).

---

## Part A — Architecture decisions

### A1. Mathematics and physics from scratch, PixiJS only for rendering

- **Decision:** Functions, derivatives, intersections, trajectories, collision detection and collision response are written by hand. PixiJS draws sprites, lines, text and particles and does nothing else.
- **Why:** The project exists to learn the mathematics. A physics engine would hide exactly the parts that are the point. Drawing pixels on a GPU teaches nothing about the curriculum, so a library is the right tool there.
- **Consequence:** The physics is small and has known gaps (see A19), but every line can be explained with school mathematics, and every formula can be tested in isolation.

### A2. Libraries do not depend on the application, and the core does not depend on the renderer

- **Decision:** Dependencies point one way only:

  ```text
  apps/game ──► libs/renderer/pixi ──► libs/math
      │                                   ▲
      └───────► libs/physics ─────────────┘
  ```

  `libs/math` imports nothing. `libs/physics` imports only `@arcforge/math`. `libs/renderer/pixi` imports `@arcforge/math` and `pixi.js`; it does not know the physics. Only the game knows all three.
- **Why:** Computation stays separate from visualization. The math and physics run in Node without a browser, which is what makes the Vitest suite fast and simple.
- **Consequence:** The renderer could be replaced, or the libraries reused in another shell (A18), without touching math or physics. Nothing in `libs/math` or `libs/physics` may import `pixi.js` or DOM APIs.

### A3. World coordinates are grid units with y pointing up; a Camera maps to the screen

- **Decision:** All positions, speeds and sizes in math, physics and levels are in grid units (Längeneinheiten), with the floor at y = 0 and y growing upwards. The world is 36 × 18 units. `Camera` (`libs/renderer/pixi/camera.ts`) converts to pixels, where y grows downwards.
- **Why:** The coordinates in the game must be the coordinates in the exercise. A point A(4 | 3) in the task text is `vec(4, 3)` in the code, and it sits on the grid line 4 of the drawn coordinate system. Screen coordinates would flip every sign and make the formulas unreadable.
- **Consequence:** The world→screen map is itself a pair of linear functions (see B14), so window size and zoom never leak into physics. Gravity is the vector (0, −g) with g = 9.81 units/s². Some comments in the libraries still say "metres"; the numbers are the same.

### A4. An analytic `Trajectory` next to the simulated `PhysicsWorld`

- **Decision:** There are two independent descriptions of a flight. `Trajectory` (`libs/physics/trajectory.ts`) is the closed form: x(t), y(t) and, with time eliminated, a `QuadraticFunction` y(x). `PhysicsWorld` (`libs/physics/world.ts`) advances bodies step by step and resolves collisions.
- **Why:** The closed form is what the exercises are about: it has a vertex, roots and a derivative, and it feeds the inspector and the aiming preview. The simulation is needed as soon as something is hit, because a bounce has no simple closed form.
- **Consequence:** Each validates the other. `libs/physics/physics.test.ts` simulates 120 steps of 1/60 s and requires the result to match `Trajectory.positionAt(2)` to 6 decimals; other tests require y(x) to agree with the parametric form and the apex to equal the vertex of the parabola. The game marks the analytic path as invalid at the first real impact (`flightValid` in `apps/game/src/game.ts`) and stops drawing it.

### A5. Exact constant-acceleration integrator instead of explicit Euler

- **Decision:** `RigidBody.integrate` uses the kinematic equations `x ← x + v·dt + ½·a·dt²`, `v ← v + a·dt`.
- **Why:** The only force is gravity, which is constant. Under constant acceleration these equations are not an approximation but the exact solution, for any step size. Explicit Euler (`x ← x + v·dt`) leaves out the `½·a·dt²` term in every step. The omissions add up to a drift of `½·a·T·dt` after time T: with g = 9.81, T = 2 s and dt = 1/60 s that is about 0.16 units, enough to miss a target that the calculation on paper says you hit.
- **Consequence:** Free flight matches the analytic parabola to rounding error, so a correct exam answer is a hit. If a non-constant force is added later (drag, wind gusts), the integrator is no longer exact and has to be reconsidered.

### A6. Fixed physics timestep of 1/240 s with an accumulator

- **Decision:** `Game.frame` adds the elapsed frame time (capped at 0.05 s) to an accumulator and steps the world in increments of `FIXED_DT = 1/240` s as often as they fit. `PhysicsWorld.step(dt)` itself accepts any `dt`; the fixed step is the game's policy.
- **Why:** The integrator is exact in free flight (A5), but collisions are not: overlap is detected only after a move. A small, constant step keeps penetration depths small, keeps fast bodies from passing through thin obstacles, and makes the same throw give the same result on a 60 Hz and a 144 Hz display.
- **Consequence:** The maximum launch speed is 22 units/s, so the ammunition (radius 0.3) moves at most about 0.09 units per step at launch. Physics cost is independent of the frame rate. There is no continuous collision detection.

### A7. Inverse mass, so static bodies need no special case

- **Decision:** `RigidBody` stores `invMass = 1/m`, and `0` for static bodies (`libs/physics/rigid-body.ts`).
- **Why:** Every impulse formula divides by mass. With inverse mass the division becomes a multiplication, and a static body, being "infinitely heavy", simply contributes 0: it receives no velocity change and no position correction.
- **Consequence:** `resolveCollision` has one code path for moving–moving and moving–static pairs. Only two guards remain: `integrate` returns early for static bodies, and a pair of two static bodies is skipped.

### A8. Impulse-based collision response with restitution, Coulomb friction and a resting threshold

- **Decision:** A contact is resolved in three steps (`libs/physics/collision.ts`): push the bodies apart along the contact normal, apply a normal impulse scaled by the restitution e (Stosszahl), then apply a tangential friction impulse limited to μ·j. The pair uses `e = max(e_a, e_b)` and `μ = √(μ_a·μ_b)`. If the approach speed is below 0.6, e is set to 0.
- **Why:** Impulses change velocity directly, which needs no forces, no springs and no stiff equations, and follows from conservation of momentum. The maximum for e means the bouncier material wins: an eraser bounces off a wall although the wall itself is not bouncy, paper does not. The geometric mean for μ means that one frictionless partner makes the whole contact frictionless. Without the resting threshold a body lying on the floor would bounce by a tiny amount forever, because gravity gives it a small downward velocity in every step.
- **Consequence:** Momentum is conserved (tested for two circles of different mass). Bodies come to rest instead of jittering. With e = 1 and μ = 0 a bounce off a static wall is an exact mirror reflection, which exercise 3 relies on (B13). The overlap is corrected fully in one step and each pair is resolved once per step, which is enough for one projectile but would not hold a stack of boxes.

### A9. Ammunition is a set of physics parameters, nothing more

- **Decision:** Paper ball, paper plane and eraser are entries of the `AMMO` table in `apps/game/src/levels.ts`: `gravityScale`, `restitution`, `friction`, `mass`. All three are the same circle of radius 0.3. `RigidBody.gravityScale` multiplies the world's gravity for that body in `PhysicsWorld.step`.

  | Ammunition | gravityScale | restitution | friction | mass |
  |---|---|---|---|---|
  | Papierkugel | 1 | 0.3 | 0.6 | 1 |
  | Papierflieger | 0.25 | 0.15 | 0.7 | 0.5 |
  | Radiergummi | 1 | 1 | 0 | 2 |

- **Why:** No ammunition needs its own code path. A plane that "glides" is still a body under constant acceleration, only a smaller one, so its path is still a parabola, the integrator is still exact (A5), and `Trajectory` still describes it when it is given the effective gravity g·gravityScale (`Game.effectiveGravity`).
- **Consequence:** Changing the ammunition changes the numbers of an exercise, not its mathematics: exercise 6 is a normal quadratic exercise with g = 9.81 / 4. There is no aerodynamic lift, and the plane does not rotate physically; its sprite is only turned into the direction of flight.

### A10. Targets are sensors

- **Decision:** A `RigidBody` with `isSensor` reports overlaps as collision events but gets no collision response (`PhysicsWorld.step`). Both kinds of target are static sensor circles: the bullseye (Zielscheibe) is one of radius 0.4, and the bin (Mülleimer) has one of radius 0.3 near its bottom.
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

- **Decision:** A level is a `LevelDef` object in `apps/game/src/levels.ts`: topic, title, task text, worked solution, gravity, launcher position, allowed ammunition, initial aim, blocks (stacks of books), ramps (cardboard), bullseyes, bins and optional guide lines. `lockAngle` fixes the angle so that only v₀ is unknown. A level belongs to the menu category whose title equals its `topic`.
- **Why:** The numbers of an exercise (Prüfungsaufgabe) are chosen so that the paper solution is the launch angle and speed, or the function itself. Keeping the exercise, its solution and its geometry in one object makes that correspondence checkable and makes adding an exercise a matter of adding data.
- **Consequence:** `gravity: 0` turns the flight path into a linear function: k becomes 0 in `Trajectory.asFunction()`, the quadratic coefficient vanishes, and the same inspector that shows parabolas shows a straight line. This is how topic 1 (Lineare Funktionen) is played with the same engine as topic 2. Categories without levels (4–8) appear in the menu as "bald".

### A14. Game modes are the learning mechanic

- **Decision:** There are three modes (`Mode` in `apps/game/src/game.ts`): `free` (Frei zielen: drag or arrow keys, live preview), `solution` (Lösung eingeben: type α and v₀) and `formula` (Formel eingeben: type the coefficients of f(x)). In `solution` and `formula` the preview, the predicted hit and the inspector values are hidden while aiming, and the ammunition rests in the launcher with speed 0.
- **Why:** With a live preview the exercise can be solved by trial and error, which is useful for building intuition but is not what an exam asks. Hiding the curve leaves calculation as the only way to a first-attempt hit. Typing the function goes one step further: the player never states an angle or a speed, the game derives them (B9), so the function is the answer.
- **Consequence:** The modes are rewarded differently (×1, ×2, ×3 XP). During a throw its curve and the inspector values are shown in every mode, and its trail stays on screen afterwards, so a miss can be analysed. `formula` rejects a curve that does not pass through the launch point, that contradicts a locked angle, that opens upwards, or that would need more than the maximum speed, with a message that says which.

### A15. DOM overlay for menu and text input, Pixi canvas for the game

- **Decision:** The playing field, the coordinate grid, the exercise panel, the inspector and all labels are drawn on the PixiJS canvas (`game.ts`). The menu, the answer panel with its input fields and the menu button are ordinary DOM elements on top of the canvas (`Interface` in `apps/game/src/ui.ts`, styled as squared paper in `style.css`).
- **Why:** Text input, focus, tab order, scrolling and buttons are what the browser is good at; rebuilding them on a canvas would be a lot of code and worse. Everything that has to line up with world coordinates belongs on the canvas, where the Camera places it.
- **Consequence:** `Game` knows nothing about the DOM overlay. `Interface` drives it through a small surface: public state (`mode`, `phase`, `paused`, `level`), methods (`loadLevel`, `setMode`, `launchFromSolution`, `launchFromFunction`) and three callbacks (`onChange`, `onSolved`, `onFinished`). The game ignores keyboard input while the menu is open or an input field has the focus. This boundary is also where an Angular shell would attach (A18).

### A16. Progress is local and small

- **Decision:** Stars and XP are computed from the number of attempts and the mode (B15). The best stars and the best XP per exercise are stored as JSON in `localStorage` under `arcforge-progress-v1`, keyed by the level title. Ranks are thresholds on the total XP.
- **Why:** Rewarding a first-attempt hit, and a harder mode, rewards calculating over guessing. Local storage needs no account and no server.
- **Consequence:** Progress belongs to one browser. Renaming a level orphans its stored result.

### A17. Procedural, seeded SVG artwork

- **Decision:** The eight SVG files in `apps/game/public/assets` (classroom, floor, paper, plane, eraser, bullseye, bin, launcher) are generated by `tools/generate-art.mjs` (`npm run art`). Random detail comes from a small deterministic generator (mulberry32) with fixed seeds. `main.ts` loads them as textures, rasterised once at load time. Stacks of books and cardboard ramps are not sprites; `game.ts` draws them with Pixi graphics from the level geometry.
- **Why:** Original artwork without licensing questions, small text files that scale to any resolution, and reproducible output: running the generator again produces the same files, so they diff cleanly.
- **Consequence:** Art is changed by editing the generator, not the SVG files. The generator is a plain Node script with no dependencies and is not part of the application bundle.

### A18. Vite and plain TypeScript now, Angular later

- **Decision:** The current application shell is a single Vite app (`apps/game`, `vite.config.mjs`) written in plain TypeScript. An Angular shell with inspector panels and labs is planned, not built.
- **Why:** The first goal was a playable, testable core. A framework adds value once there are forms, panels and several views; the menu and answer panel are still small enough for plain DOM code.
- **Consequence:** Because of A2 the libraries can be moved under an Angular application unchanged, and `ui.ts` is the part a framework would replace. The import aliases are defined twice and must be kept in step: `tsconfig.json` (`paths`) for the type checker and `aliases.mjs` for Vite and Vitest.

### A19. Current limitations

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
- The tests cover `libs/math` and `libs/physics`. The game layer (`apps/game/src`) has no automated tests.
- `libs/statistics` and `libs/ai` are empty.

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

Frei zielen, dragging (pointer handler in `bindInput`). The ammunition is pulled back like a rubber band, so the throw goes the opposite way:

```text
pull = pointer − launcher                      in world coordinates
α    = atan2(−pull.y, −pull.x)                 unless the angle is locked
v0   = clamp(|pull|, 0, 2.4) / 2.4 · 22        2.4 = maximum pull, 22 = maximum speed
```

Frei zielen, arrow keys (`nudgeAim`): α changes by 0.1° and v0 by 0.05 per key press, ten times as much with Shift; α is kept within ±89° and v0 within [1, 22].

Lösung eingeben (`launchFromSolution`): α in degrees and v0 are taken as typed, with |α| < 90° and 0 < v0 ≤ 22.

Formel eingeben (`Game.launchFromFunction`). The player types f(x) = a·x² + b·x + c, and the launch follows from the function alone. This is B8 read backwards:

```text
|f(x0) − y0| ≤ 0.05                    the curve must pass through the launch point A(x0 | y0)
s  = f'(x0) = 2a·x0 + b                launch slope
α  = arctan(s)                         must be within 0.5° of a locked angle
vx = √( g / (−2a) )                    from a = −g / (2·vx²); needs a < 0
v0 = vx / cos(α) = vx·√(1 + s²)        must not exceed 22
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

Special case used by exercise 3 (the eraser: e = 1, μ = 0, against a static wall). The formulas above reduce to the law of reflection (Einfallswinkel = Ausfallswinkel):

```text
v' = v − 2·(v·n)·n                     the normal component is reversed, the tangential kept
```

Against a vertical wall this turns a path of slope m into one of slope −m, which is why aiming at the mirror image B′ hits B. The centre of the eraser turns around one radius (0.3) before the wall's face.

### B14. Camera transform — `libs/renderer/pixi/camera.ts`

World (grid units, y up) to screen (pixels, y down), and back:

```text
sx =  scale·x + offsetX  (+ shake.x)           toScreen
sy = −scale·y + groundY  (+ shake.y)

x = (sx − offsetX) / scale                     toWorld (ignores shake)
y = (groundY − sy) / scale
```

Fitting a world of W × H units into a viewport of w × h pixels with a ground band of g pixels:

```text
scale   = min( w / W, (h − g) / H )            pixels per unit
offsetX = (w − W·scale) / 2                    centred horizontally
groundY = h − g                                screen y of the world's y = 0
```

The game uses W = 36, H = 18 and a ground band of 96 pixels.

### B15. Inspector and scoring — `apps/game/src/game.ts`, `apps/game/src/ui.ts`

What the inspector shows (`drawMathOverlay`), all taken from the functions above:

```text
f(x)                   the trajectory as a function                       (B8)
f'(x) = 2a·x + b       its exact derivative                               (B3)
f'(x0)                 launch slope; drawn as the tangent at the launch point
S(xs | ys)             vertex, if it lies ahead of the launch point       (B3)
N(x | 0)               root: where the path reaches the floor y = 0       (B8)
```

Predicted first intersection with an obstacle (`predictFirstHit`), while aiming in Frei zielen. Every candidate is an intersection of the parabola with a line; the nearest one ahead of the launch point is shown as P:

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

Scoring (`starsFor`, `MODE_MULTIPLIER`; stored and summed in `ui.ts`):

```text
stars = 3   if solved at the first attempt
        2   if solved within three attempts
        1   otherwise
XP    = stars · 10 · multiplier        multiplier: Frei zielen 1, Lösung eingeben 2, Formel eingeben 3
```

Per exercise the best stars and the best XP are kept. Ranks by total XP: Erstklässler (0), Zettelwerfer (60), Kurvenkenner (180), Tangenten-Ass (360), Parabel-Profi (540). The maximum is 90 XP per exercise.

### B16. Plotting and particles — `libs/renderer/pixi/draw.ts`, `particles.ts`

```text
segments = max(1, ⌈ |x_end − x_start| / 0.15 ⌉)    a curve is drawn as short straight pieces,
                                                   one per 0.15 units of x
```

```text
vy ← vy − g·dt                 particles: semi-implicit Euler, cosmetic only
p  ← p + v·dt
```

### B17. Planned formulas (not yet implemented)

None of the following exists in the code. They are the intended content of phases 4 and 5 and of topics 5–8.

```text
θ = (α, v0)                                    the parameters to optimise

L(θ) = (x_hit(θ) − x_target)² + (y_hit(θ) − y_target)²
                                               loss of a throw: squared miss distance

θ ← θ − η·∇L(θ)                                gradient descent update, learning rate η

∂L/∂θi ≈ ( L(θ + h·ei) − L(θ − h·ei) ) / 2h    gradient by central differences (as in B4)
```

```text
x̄  = (1/n)·Σ xi                                mean
s² = (1/(n − 1))·Σ (xi − x̄)²                   sample variance
hit rate = hits / throws

φ(x) = 1/(σ·√(2π)) · e^( −(x − μ)² / (2σ²) )   normal distribution, for random deviations
                                               of angle, speed and wind
```
