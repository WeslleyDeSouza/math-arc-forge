# ArcForge

An interactive playground for applied mathematics, computational physics, and artificial intelligence, built from first principles.

`TypeScript` · `PixiJS` · `Physics` · `Machine Learning`

**Live demo:** <https://weslleydesouza.github.io/math-arc-forge/>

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

In the Student profile (see below) you only compute the mathematics of the exercise, and α and v₀ follow automatically from your validated results.

The exercise texts and the interface are in German, as they are at school. Coordinates are grid units (Längeneinheiten). Each exercise brings its own coordinate system, so the numbers on screen are the numbers of the exercise, small and negative ones included.

There are 33 exercises in seven categories. Seven are written for the game as an introduction; six are modelled on the exercise sheets and the mock exam of my mathematics module at FHNW, in my own wording but with the original functions and points, so solving the sheet by hand gives the numbers the game needs (the menu shows the source of each of these); five each are on Kurvendiskussion, Optimierung, Wahrscheinlichkeitsrechnung and Statistik. The numbers of the probability and statistics exercises are made up in the style of the exam exercises; quantiles are computed with the n·p rule of the FHNW course.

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
| 14 | Kurvendiskussion | Nullstellen eines Polynoms 3. Grades | Papierkugel or Radiergummi | All roots of p(x) = 0.25x³ − 0.75x² − x + 3 (guess one, then polynomial division). The throw starts in the smallest root, hits a bullseye where p crosses the y-axis and drops into the bin in the largest root: f(x), α and v₀. | Own exercise |
| 15 | Kurvendiskussion | Hoch- und Tiefpunkt | Papierkugel or Radiergummi | p′ and p″ of p(x) = −0.125x³ + 1.5x + 2, its extrema and which is the maximum. The throw goes from the minimum over the maximum into the bin in the root: α and v₀. | Own exercise |
| 16 | Kurvendiskussion | Wendepunkt und Wendetangente | Papierflieger | Extrema, inflection point (p″ = 0) and curvature of p(x) = −0.125x³ + 0.75x² + 1, and the tangent in the inflection point, along which the plane glides: α. | Own exercise |
| 17 | Kurvendiskussion | Steilste Stelle der Achterbahn | Papierkugel or Radiergummi | Monotonicity and curvature of p(x) = 0.5x³ − 3x² + 4.5x + 1 and the point of steepest descent. The throw from A(−2 \| 1) has to enter a tube there in the track's direction: m, k, α and v₀. | Own exercise |
| 18 | Kurvendiskussion | Steckbriefaufgabe: Achterbahn | Papierkugel or Radiergummi | The cubic with a maximum in H(0 \| 4) and an inflection point in W(2 \| 2) from four conditions, and its minimum T. A horizontal throw from H into the bin in T: v₀. | Own exercise |
| 19 | Optimierung | Gewinnmaximum | Papierkugel or Radiergummi | The profit function G(x) = E(x) − K(x), its maximum H from G′(x) = 0, checked with G″. The trajectory has its vertex in H: α and v₀. | Own exercise |
| 20 | Optimierung | Betriebsoptimum | Papierflieger | The quantity with the lowest unit cost k(x) = K(x) / x from k′(x) = 0, and the angle of the straight glide from the origin to that point of the cost curve. | Own exercise |
| 21 | Optimierung | Grösstes Plakat unter dem Bogen | Papierkugel or Radiergummi | The rectangle of largest area under the arch p(x) = 12 − (x − 20)² / 9: objective function A(u), its maximum, the two upper corners. The throw passes through both: α and v₀. | Own exercise |
| 22 | Optimierung | Maximale Wurfweite | Papierkugel or Radiergummi | With v₀ fixed at 14, the angle of largest range from R′(α) = 0. The bin stands exactly at the maximum range; angles far from the optimum fall short (the bin is forgiving, roughly 45° ± 9°). | Own exercise |
| 23 | Optimierung | Sparsamster Wurf | Papierkugel or Radiergummi | The launch slope m that reaches Z(16 \| 12) with the least speed, by minimising v₀²(m) with the quotient rule. The speed is capped just above that minimum: α and v₀. | Own exercise |
| 24 | Wahrscheinlichkeitsrechnung | Lose ziehen | Papierkugel or Radiergummi | P(exactly 2 wins) when 3 of 10 tickets with 4 wins are drawn without replacement: C(4, 2)·C(6, 1) / C(10, 3) = 0.3. The bin stands at x = 2 + 20·P on a probability ruler; the angle is locked at 45°: v₀. | Own exercise |
| 25 | Wahrscheinlichkeitsrechnung | Glücksrad | Papierkugel or Radiergummi | E(X) and σ of the payout of a wheel of fortune (2, 7 or 12 CHF with p = 0.6, 0.2, 0.2, stake 6 CHF), and whether the game is fair. The bullseye sits in Z(E(X) \| σ), the vertex of the throw from O(0 \| 0): α and v₀. | Own exercise |
| 26 | Wahrscheinlichkeitsrechnung | Bayes: Alarm im Prüfgerät | Papierflieger | P(D ∩ A), P(A) and P(D \| A) from the probability tree drawn on the wall. The plane glides straight from the origin to B(20·P(A) \| 20·P(D ∩ A)), so the slope of its path is P(D \| A): α. | Own exercise |
| 27 | Wahrscheinlichkeitsrechnung | Zehn Freiwürfe | Papierkugel or Radiergummi | X ~ B(10, 0.7): P(X = 8), P(X ≥ 8) and E(X). The histogram is pinned to the wall; the bullseye replaces the missing pin at (8 \| 20·P(X = 8)). The angle is locked at 45°: v₀. | Own exercise |
| 28 | Wahrscheinlichkeitsrechnung | Windböe: Landezone | Papierkugel | A horizontal throw that lands at x = 14 without wind: v₀. Every throw draws its own wind W ~ N(μ = 0.6, σ = 3), so the landing point is X ~ N(14.3, 1.5²). The probability of landing in the zone 12.2 ≤ x ≤ 15.8, and the 97.5 % quantile. | Own exercise |
| 29 | Statistik | Mittelwert und Median | Papierkugel or Radiergummi | Median and mean of ten waiting times with an outlier. The bullseye hangs above the median, the bin stands at the mean; from both, f(x) = 2 + m·x − k·x², α and v₀. Why is the mean to the right of the median? | Own exercise |
| 30 | Statistik | Häufigkeitstreppe | Papierkugel or Radiergummi | Frequency table (fⱼ, Fⱼ) of 25 app ratings and the median class; the stacks of books form the cumulative frequencies as a staircase. The bullseye sits above the step of the median class, the angle is locked at 45°: v₀. | Own exercise |
| 31 | Statistik | Ausreisser-Zaun | Papierkugel or Radiergummi | Q1, Q3 and IQR of twelve delivery times with the n·p rule, and the upper outlier fence Q3 + 1.5·IQR, where the bin stands. A boxplot lies on the floor. The angle is locked at 45°: v₀. Which value is an outlier? | Own exercise |
| 32 | Statistik | Ein-Sigma-Bereich | Papierkugel or Radiergummi | Mean x̄ and sample standard deviation s of eight study times. Two bullseyes mark x̄ ± s at the same height, so the vertex of the throw lies at x̄: f(x), α and v₀. | Own exercise |
| 33 | Statistik | Regressionsflug | Papierflieger | The least-squares line ŷ = a + b·x of eight pairs (advertising budget, sales), r and R². The plane glides from (0 \| a) through the centroid (x̄ \| ȳ) to the forecast for x = 14: α. How reliable is the forecast? | Own exercise |

The levels are plain data in `apps/game/src/levels.ts`, `levels-fhnw.ts`, `levels-kurven.ts`, `levels-optimierung.ts`, `levels-wahrscheinlichkeit.ts` and `levels-statistik.ts`, each with its worked solution. In Kurvendiskussion and Optimierung the flight is still a parabola or a straight line; the function under discussion is drawn on the board, and its special points (roots, extrema, inflection point, optimum) decide where the targets are or which launch is the best one. In Wahrscheinlichkeitsrechnung and Statistik the answer is a probability or a statistic, and it decides where the target sits: on a probability ruler, at (E(X) | σ), at the median, at an outlier fence, at x̄ ± s, on the regression line. The levels compute these numbers from their data with the statistics and probability libraries, so data, lesson and target cannot drift apart.

### Four levels of support

Before an exercise you choose how much support you get. The support fades as your competence grows.

| | Theory | Approach | Steps | Error analysis | Curve preview | XP |
|---|---|---|---|---|---|---|
| **Lernen** | Explained | Asked, with feedback on every option | Guided, checked one by one | Immediately | In the last phase | ×1 |
| **Trainieren** | – | – | Hints on demand | Immediately | After the throw | ×2 |
| **Prüfung** | – | – | – | At the end | – | ×3 |
| **Frei spielen** | – | – | – | – | Live, while aiming | ×1 |

- **Lernen** leads through an exercise in four phases. *Verstehen*: what is given, what is sought. *Ansatz*: pick the right method among plausible wrong ones, and read why each is right or wrong. *Rechnen*: enter the intermediate results one at a time. Each step says why it is needed, which rule applies and with which values; the results so far stay visible as "Bisher berechnet", and every solved step is drawn into the scene (a point, a line, a parabola, a slope triangle, the launch angle). *Werfen*: enter the result and watch it fly; the curve follows the typed values immediately.
- **Trainieren**: you calculate on paper and type either α and v₀, or the function f(x) = a·x² + b·x + c (or m·x + b), from which the throw is derived. In the Student profile you type the key results of the exercise instead (see below). Hints are available one at a time; each gives the idea of the next step, never a number. After a miss the game tells you what probably went wrong.
- **Prüfung**: five exercises drawn from all topics, randomly generated ones among the candidates. One attempt each, no hints, no worked solution, the clock runs. Topic and title are hidden, so nothing tells you which method to use. The evaluation, with the error analysis for every miss, comes at the end.
- **Frei spielen**: simply aim and throw. Drag the ammunition, use the arrow keys or type α and v₀, and watch the curve change. For breaks and for experimenting.

Inputs accept a decimal comma and simple fractions such as `4/3`.

### Two learning profiles: Student and Expert

The support level says how much help you get; the profile says what you have to calculate. The two are independent, and the menu asks "Was willst du rechnen?".

- **🎓 Student** (the default): only the mathematics of the curriculum, such as function equations, roots, derivatives, extrema, statistics and probabilities. The launch angle α, the speed v₀ and other physics of the throw are calculated by ArcForge. In Lernen the physics steps are left out, and in the phase *Werfen* the curve already shows the derived throw. In Trainieren and Prüfung the panel asks for the key results of the exercise (Zielgrössen) and throws with "Prüfen und werfen" once all of them are right; a wrong key result means no throw, and the attempt counts. The physics skills (*Wurfparabel (α, v₀)*, *Spiegelung*) are neither shown nor measured, because values derived automatically are no demonstrated competence. Transfer exercises outside the exam curriculum (the reflection at a wall) are left out of the exam.
- **🚀 Expert**: everything, including the physics. You type α and v₀ or the function f(x), as described above.

The choice is stored in the browser (`arcforge-profile-v1`) and kept in the address bar (`profile=student` or `profile=expert`).

### Given and sought: what the scene shows

A target that sits on a calculated position, such as a bullseye in the vertex or a bin at the mean, would give the answer away if it were drawn from the start. Every object of a level (bullseyes, bins, pinned points, marker lines, drawn functions, landing zones) is therefore either *given*, stated in the task and always drawn, or *sought*, and then it is shown depending on the support level:

| | Sought objects |
|---|---|
| **Lernen** | Hidden while you understand, choose the approach and calculate; shown from the phase *Werfen* |
| **Trainieren** | Hidden until you click "🎯 Ziel zeigen", which counts as help |
| **Prüfung** | Hidden until the exercise is solved |
| **Frei spielen** | Always shown |

Hidden targets still count when they are hit, and a target becomes visible once it is hit. When the exercise is solved, everything is shown.

### Chance: wind and landing zones

In "Windböe: Landezone" chance is part of the game. Every throw draws its own horizontal wind from a normal distribution, with a seeded random number generator, so a restart replays the same gusts. The wind acts until the first impact. The curve and the preview always show the throw without wind, and the inspector shows the wind model and the gust of the current throw. The throw has to land first inside the green landing zone on the floor. Even with the right v₀ it lands there only with the calculated probability P; a miss with the right values is reported as "Pech mit dem Wind" and not recorded as a mistake, and in Prüfung it counts as solved.

"🎲 100 Würfe simulieren" throws 100 times without animation. The scene shows the landing points as a histogram with the normal curve N(μ, σ) of the theory, and the panel compares the hit rate with P. The more throws, the closer the rate comes to P (law of large numbers). The simulation counts as help and is offered where α and v₀ are typed (Expert profile, not in Prüfung).

### Error analysis

A miss is not just "wrong". The game compares your answer with the correct one and checks whether it matches a typical slip: Δx and Δy swapped, the slope entered instead of the angle, a sign error, the calculator in radians, vx instead of v₀, a missing factor 2. It sorts the mistake into one of four kinds, each with its own remedy: wrong approach, calculation error, application, or rounding. When the result alone does not reveal the mistake, it says in which direction you are off.

### Random exercises

Remembering a result is not understanding a method. For three exercise types (line through two points, intersection of two lines, parabola from its vertex) the game generates new numbers every time, complete with task text, worked solution and guided lesson. `Enter` after a hit brings the next one.

The **Ableitungstrainer** in Differentialrechnung works the same way for the derivative rules: Potenz- und Summenregel, Produktregel, Quotientenregel and Kettenregel. Each exercise draws a random function on the board. The paper plane starts on the curve in P(x₀ | f(x₀)) and glides without gravity along the tangent, so the launch angle is α = arctan f′(x₀), and only the right derivative hits the bullseye that sits on the tangent. The approach question asks which rule fits the function.

### Mathematical Mastery

The menu shows a mastery value for each of fourteen skills, from *Steigung & Geradengleichung* to *Wahrscheinlichkeit & Verteilungen*; in the Student profile the two physics skills are left out. *Funktionsscharen & Ortskurven* and *Machine Learning* are listed as "bald". The value rises substantially only when you solve exercises without help; guided or hinted solutions lift it a little and never lower it. Each unaided success doubles the time until a skill is due for review (1, 2, 4, 8 days). From this the game recommends the next unit: the skill to practise, with which support level, and why.

### Ammunition and targets

| Ammunition | Behaviour |
|---|---|
| Papierkugel (paper ball) | Normal gravity, hardly bounces. |
| Papierflieger (paper plane) | Glides: only a quarter of the gravity acts on it. |
| Radiergummi (eraser) | Bounces perfectly elastically and without friction. |

Targets are the Zielscheibe (a bullseye sticker, hit it anywhere), the Mülleimer (a waste-paper bin, which only counts when the paper drops in from above) and the Landezone (a stretch of the floor where the throw has to come down first). Stacks of books and cardboard ramps are in the way. Data can be pinned to the wall as points (a dot plot, a scatter plot, a histogram), and dashed marker lines show values such as the median, the quartiles or an outlier fence.

### Stars and XP

An exercise solved at the first attempt earns three stars, within three attempts two, otherwise one. XP = stars × 10 × the multiplier of the support level. Stars and XP are the game layer; mastery is the measure that counts. Both are kept in the browser's local storage (`arcforge-progress-v1` and `arcforge-mastery-v1`), next to the chosen profile (`arcforge-profile-v1`) and the position of the learning panel (`arcforge-panel-v1`).

## Learning scope

Eight topics, each mapped to something the game needs. They are the categories of the game's menu. Topics 1–7 have exercises; 8 is listed in the menu as "bald" (coming soon).

| # | Topic | In the game | Status |
|---|---|---|---|
| 1 | Lineare Funktionen | Lines, slopes, obstacles | Implemented |
| 2 | Quadratische Funktionen | Trajectories, roots, vertices | Implemented |
| 3 | Differentialrechnung | Tangents, flight direction, rates of change | Implemented |
| 4 | Kurvendiskussion | Roots, extrema and inflection points of a cubic decide where the targets are. Automatic analysis of the trajectory is still planned | Exercises implemented |
| 5 | Optimierung | Extremum problems: the optimum decides the target or the best launch. Auto-aim with gradient descent is still planned | Exercises implemented |
| 6 | Wahrscheinlichkeitsrechnung | Kombinatorik, Laplace, expected value and σ, Bayes, binomial and normal distribution decide where the targets are; random wind, landing zones and hit probability | Implemented |
| 7 | Statistik | Mean, median, frequency table, boxplot and outlier fences, standard deviation, regression and correlation decide where the targets are | Implemented |
| 8 | Machine Learning | Train a model that aims by itself | Planned |

The module also covers Funktionsscharen and Ortskurven, deskriptive and bivariate Statistik, Kombinatorik, and diskrete and stetige Verteilungen. Kurvendiskussion, Optimierung (extremum problems with one variable, including profit maximum and Betriebsoptimum), descriptive and bivariate statistics, combinatorics and the binomial and normal distribution now have exercises. Funktionsscharen and Ortskurven are still planned.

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
| Probability | Modelling uncertainty: wind as a normally distributed random variable, the probability of landing in a zone |
| Statistics | Placing targets at statistics of data; comparing simulated landings with the theory |
| Machine learning | Learning optimal strategies |

Every formula used in the code is listed, with the file it lives in, in the formula reference of [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Capabilities

### Interactive Physics Playground (implemented)

- Projectile motion, with gravity configurable per level and per ammunition (zero gravity turns the flight into a linear function)
- Configurable launch angle and velocity, or a launch derived from a typed function; an exercise can fix the speed or cap it
- Mathematical trajectory visualization on a coordinate grid, with a coordinate system per exercise and the axes drawn in
- Collision detection: circle against circle, axis-aligned box and line segment
- Collision response with restitution and Coulomb friction
- Sensor bodies for targets
- An extra constant acceleration per body, used for the wind; the integrator stays exact
- Landing zones, with the landing point computed exactly between two physics steps

### Statistics and Probability Engines (implemented)

- Descriptive statistics: mean, median, quantiles with the n·p rule of the FHNW course, quartiles, IQR, outlier fences, boxplot, variance and standard deviation (sample and population), frequency table, mode
- Bivariate statistics: covariance, Pearson correlation, least-squares regression line, residuals, R²
- Counting (permutations, variations, combinations), Laplace probability, expected value and variance of a discrete random variable
- Binomial distribution, and the normal distribution with density, distribution function (via erf/erfc) and quantile
- A seeded random number generator (mulberry32) and normally distributed samples (Box–Muller), so every random throw can be replayed

### Mathematical Inspector (implemented for the flight path)

- Live function equation f(x) and first derivative f′(x) of the current throw
- Launch angle, launch speed and launch slope f′(x₀), with the tangent at the launch point
- Vertex and root
- Predicted first intersection with an obstacle (line/parabola intersection)
- In flight: the tangent at the projectile and f′(x) = vy/vx, live
- The trail of the previous attempt stays visible for comparison

Still to come: second derivative and a full curve analysis (Kurvendiskussion).

### Learning Engine (implemented for topics 1–7)

- Guided lessons in four phases for all 33 exercises, with the reason, rule and values of every step and a picture of each solved step
- Steps marked as mathematics or physics, and the key results of an exercise, for the Student and Expert profiles
- Error classification by reproducing typical slips
- Mastery tracking per skill, counting only unaided work as evidence
- Spaced repetition and a recommended next unit
- Exam mode with mixed topics, one attempt, timing and a final evaluation
- Sought targets hidden according to the support level, so the scene does not give the answer away
- Random exercises for three exercise types, and the Ableitungstrainer for four derivative rules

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

### Release

`.github/workflows/pages.yml` publishes the game on GitHub Pages. On every push to `main`, or when started manually, it runs `npm ci`, `npm test` and `npm run build` and deploys `dist/`; a failing test stops the release. One-time setup in the repository: Settings → Pages → Source: "GitHub Actions". The site is then served at <https://weslleydesouza.github.io/math-arc-forge/>.

### Links that remember where you were

The address bar keeps the current place, so a reload or a bookmark lands in the same spot: `?mode=learn&profile=student&level=scheitelpunktform&phase=2&step=3`, `?mode=train&profile=expert&level=…&input=formula`, `?mode=train&topic=quadratische-funktionen` for the menu on a category, or `level=zufall-lineare-funktionen` for a random exercise. `profile` is always written; a link with `profile=student` or `profile=expert` opens the game in that profile. Exams are deliberately not restored: a reload must not be a way to retry a task.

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

Next to "Werfen", the button "👁 Vorschau" checks the entered values without throwing: the curve grows from the launch point to where it would end, with the landing point and, at each target, the height of the curve compared with the target. It counts as help, so a solve after it is not recorded as unaided, and it is not available in Prüfung. In Trainieren, "🎯 Ziel zeigen" draws the sought targets of the exercise; it counts as help too.

The buttons "‹ Zurück" and "Weiter ›" at the bottom left switch to the previous or next exercise; for a random exercise, "Weiter ›" generates a new one. In Lernen, a "‹ Zurück" button in the panel goes one phase or one calculation step back. In Prüfung the navigation buttons are hidden and `H`, `R` and the ammunition keys are disabled.

The learning panel can be placed on the left, in the middle or on the right with the buttons ◧ ▣ ◨ in its top bar, or dragged anywhere by its grip ("⠿ verschieben"). The position is remembered.

## Architecture

The mathematical core is independent of the rendering framework.

- **Math Engine** (`libs/math`): Mathematical functions, derivatives, equations and numerical methods.
- **Statistics Engine** (`libs/statistics`): Descriptive and bivariate statistics of data. Pure functions, no dependencies.
- **Probability Engine** (`libs/probability`): Counting, random variables, binomial and normal distribution, seeded random numbers. Pure functions, no dependencies.
- **Learning Engine** (`libs/learning`): Lessons, math and physics steps, key results, error classification, mastery tracking and adaptive recommendation. No UI, no rendering.
- **Physics Engine** (`libs/physics`): Motion, gravity, wind, trajectories and collisions.
- **Visualization** (`libs/renderer/pixi`): GPU-accelerated 2D rendering using PixiJS.
- **Application** (`apps/game`): The game on a PixiJS canvas, plus a DOM overlay for the menu and the learning panel. The profiles, the given/sought visibility rules and the chance model (wind, landing zones) live here as plain TypeScript without PixiJS. Currently a plain Vite + TypeScript shell; an Angular shell with inspector panels and labs is planned.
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
| Statistics | Custom |
| Probability and random numbers | Custom |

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
│           ├── ui.ts         Menu, profiles, learning panel, exam, mastery dashboard (DOM)
│           ├── profile.ts    Student and Expert profile: which steps and skills count
│           ├── visibility.ts Given vs. sought: which objects the scene may show
│           ├── chance.ts     Wind, landing zones, landing distribution, simulation
│           ├── lessons.ts    Skills and the guided lessons of categories 1–3
│           ├── lessons-kurven.ts, lessons-optimierung.ts   Guided lessons of categories 4 and 5
│           ├── lessons-wahrscheinlichkeit.ts, lessons-statistik.ts   Guided lessons of categories 6 and 7
│           ├── lesson-index.ts   All lessons by level title
│           ├── generators.ts Random exercises
│           ├── derivative-trainer.ts   Ableitungstrainer: random exercises for four derivative rules
│           ├── levels.ts     Own exercises, ammunition, categories, level order
│           ├── levels-fhnw.ts  Exercises modelled on the FHNW course sheets
│           ├── levels-kurven.ts, levels-optimierung.ts   Exercises of categories 4 and 5
│           ├── levels-wahrscheinlichkeit.ts, levels-statistik.ts   Exercises of categories 6 and 7
│           ├── *.test.ts     Tests of lessons, levels, profiles, visibility and the trainer
│           └── style.css     Menu and learning panel, styled as squared paper
├── libs/
│   ├── math/                 @arcforge/math         functions, derivatives, intersections
│   ├── statistics/           @arcforge/statistics   descriptive statistics, regression and correlation
│   ├── probability/          @arcforge/probability  counting, distributions, seeded random numbers
│   ├── physics/              @arcforge/physics      trajectory, rigid bodies, collisions, world
│   ├── learning/             @arcforge/learning     lessons, error classifier, mastery, recommendation
│   ├── renderer/pixi/        @arcforge/renderer     camera, function plotting, particles
│   └── ai/                   empty, planned
├── tools/
│   └── generate-art.mjs      Procedural, seeded SVG art generator (npm run art)
├── docs/
│   ├── ARCHITECTURE.md       Architecture decisions and formula reference
│   └── screenshots/
├── .github/workflows/pages.yml   Test, build and deploy to GitHub Pages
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
| Statistics and probability | Custom implementation |
| Physics | Custom implementation |
| Learning engine | Custom implementation |
| Artwork | Procedurally generated SVG (Node script) |
| Artificial intelligence | TypeScript / Python (planned) |
| Testing | Vitest: unit and mathematical validation tests |
| Release | GitHub Actions, GitHub Pages |

The libraries do not depend on the application framework, so they can be reused unchanged when the Angular shell arrives.

## Roadmap

- [x] Mathematical core (linear and quadratic functions, derivatives, tangents, intersections)
- [x] Interactive projectile simulation
- [x] Collision detection
- [x] Mathematical inspector (function, derivative, vertex, root, predicted intersection)
- [x] Differential calculus visualization, basic (launch tangent, live tangent and f′(x) in flight; curve analysis is open)
- [x] Menu and progress (stars, XP)
- [x] Learning engine: four support levels, guided lessons, error analysis, mastery tracking, spaced repetition, exam mode
- [x] Random exercises (three generators, plus the Ableitungstrainer for four derivative rules)
- [x] Exercises for Kurvendiskussion and Optimierung
- [x] Release to GitHub Pages on every push to `main`
- [x] Statistics and probability engines; exercises for categories 6 and 7
- [x] Random wind, landing zones and a simulation of many throws
- [x] Learning profiles Student and Expert
- [x] Sought targets hidden according to the support level
- [ ] Exercises for category 8
- [ ] Numerical optimization
- [ ] Intelligent targeting agent
- [ ] Reinforcement learning experiments
- [ ] Angular application shell

### Ideas / backlog

- Card houses and stacks of books that topple over. This needs rotating rigid bodies and box–box collision, which the physics engine does not have yet.
- Bonus targets.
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

**Working today:** topics 1–7 (linear functions, quadratic functions, differential calculus, Kurvendiskussion, Optimierung, Wahrscheinlichkeitsrechnung, Statistik) with 33 exam exercises, six of them modelled on FHNW course sheets, plus random exercises for three exercise types and the Ableitungstrainer; four support levels from guided learning to a timed exam; the Student and Expert profiles; sought targets that stay hidden until the support level allows them; error analysis; mastery tracking with spaced repetition and a recommended next unit; three kinds of ammunition; random wind with landing zones and a simulation of many throws; the live inspector; and custom math, statistics, probability and physics engines. 460 tests in 14 files pass. They cover the math, statistics, probability, physics and learning libraries, the lessons, the profiles, the visibility rules, the Ableitungstrainer and the mathematics of the exercises of categories 4–7; the analytic trajectory and the simulation are tested against each other, and so are the computed landing probability and a seeded simulation of many throws.

**Not yet built:** exercises for category 8 and for Funktionsscharen and Ortskurven, automatic curve analysis of the trajectory, gradient-descent auto-aim, the machine learning agent, and the Angular shell. `libs/ai` is an empty placeholder. Everything marked "planned" above is the intended roadmap, not existing functionality.

---

**ArcForge — Mathematics in Motion.**

Built to explore the intersection of software engineering, mathematics, physics, and artificial intelligence.
