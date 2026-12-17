# Tracer notes: why some lines are the way they are

The comments in `glsl/tracer/` say what the code does. This file holds what
used to sit beside them: the bugs that led to a line, the things that were
tried and taken back, and the reasoning behind a number. It is organised by
file. If you are about to simplify a line that looks fussy, look here first.

Longer write-ups live elsewhere: marching in [marching.md](marching.md), the
material model in [material-system.md](material-system.md), curved light in
[curved-light-blackhole.md](curved-light-blackhole.md), light aiming in
[light-sampling-deferred.md](light-sampling-deferred.md), the camera in
[camera-plan.md](camera-plan.md), the debug views in
[debug-suite.md](debug-suite.md).

---

## constants.glsl

- **`HIT_TOLERANCE` is worked out, not chosen.** It must cover every point the
  marcher can stop at, or the read of the surface finds nothing and the bounce
  passes straight through. `raymarch` accepts a hit within
  `EPSILON*(1 + MARCH_CONE*t)`. The lookup backs off by up to `GEO_EPS`, so it can
  sit up to `GEO_EPS*(2 + MARCH_CONE*t)` from the surface, with `t` up to
  `maxDist`. A scene that made `EPSILON` coarser against a fixed `HIT_TOLERANCE`
  would get a band too narrow: a silent, occasional wrong-material bug. The
  margin of 1.2 reproduces the value it had when it was tuned by hand:
  1.2 × 0.001 × (2 + 0.005 × 100) = 0.003.
- **`GEO_EPS` has a floor.** `EPSILON` says how close counts as a hit;
  `GEO_EPS` is how far to back off or push off. That cannot be finer than a
  float can place a point (about 2e-6 at a distance of 16). One fractal scene
  marched at `EPSILON = 1e-7`, and with the band worked out from that, 54% of
  its key-light hits were claimed by no object. For every scene whose
  `EPSILON` is above the floor, `GEO_EPS` is `EPSILON`.
- Until December 2026 these constants were written by
  `js/shaderData/buildShaders.js` as one generated block. It now generates
  only the four scene settings `epsilon`, `normalEpsilon`, `maxDist` and `maxSteps`.

## trace/raymarch.glsl

- **Separate distance from placement.** The marcher estimates the distance as
  `t + radius`, bounded by the ray origin and the nearest analytic hit.
  `stepForward` uses the full distance for absorption and emission. Subtracting
  an offset here could make a short distance negative and turn absorption into gain.
  `landOnSurface` reads the material and normal from the incoming side,
  up to `GEO_EPS` short of the hit (half that after a subsurface walk).
  Reading exactly on the surface once caused rings of speckle at head-on
  incidence. The outgoing normal push starts at the estimated hit itself,
  so the lookup offset doesn't also shift the next ray.
- **The stop distance is tested with the safe radius, not the relaxed step.**
  A relaxed step is a guess that the next sample checks. If the march exits on
  the guess, that check never runs, and a marched surface sitting just in
  front of an exact one (a glass on the floor) is skipped at grazing angles.
  A cup on a floor lost its whole bottom band this way.
- **The overlap test assumes straight rays.** If the space ever becomes curved
  for ordinary rays, re-derive it or set `MARCH_RELAX` to 1 or less. The
  growing hit tolerance has no such assumption.
- `MARCH_RELAX` and `MARCH_CONE` were live knobs while they were being tuned
  across the scene library; they are constants now.

## trace/pathTrace.glsl

- **The roulette tail** (`RR_TAIL_LEN`, `RR_TAIL`). A hard stop at
  `maxBounces` visibly darkened the glass Klein bottle at 6 bounces
  compared with 32. A path through clear glass can still carry full
  weight when it reaches that limit.

  The loop now allows 12 more steps. Each collects light before the
  surface roulette test. For a path through untinted glass that keeps
  hitting surfaces, the first extra step is certain and each subsequent
  step has a 75% chance of following the last. That gives
  `1 + 0.75 + … + 0.75^11 ≈ 3.87` extra steps on average.

  Each survivor's weight increases by a factor of `1 / 0.75`. This
  preserves the expected contribution of every step within the tail.
  The loop still discards all light beyond the final step. How much
  that matters depends on where the path finds light.
- **A delayed start for roulette was tried and reverted (August 2026).**
  Skipping roulette for the first bounces smooths speckle on dark walls, but
  with walls of albedo 0.1 and expensive marching it tripled the cost of most
  primary paths, and glass scenes converged slower at equal time. Roulette at
  the first bounce stays.

## trace/mediumWalk.glsl

- **The walk assumes it starts inside.** The normal push can cross a thin
  wall or fall short of an estimated surface. If the first flight also ends
  outside, bisection can report an exit almost immediately. Shorter pushes
  helped some internal reflections but longer ones helped entry into the
  Togliatti shell. We keep one fixed push and accept occasional errors near
  fine detail.
- **Up to 16 halvings in `firstBoundary`.** The endpoint method's precision is the step
  length over 2^N, and a step is a full random flight. At mean free paths
  near 1, ten halvings could leave the exit farther from the surface than
  `HIT_TOLERANCE`, and the read of the surface that follows then found nothing.
- **Fly first, then scatter.** Scattering at the entry point threw away the
  direction the ray came in with: at `scatter = 1`, up to half of all entering rays
  turned straight back out, and the walk did not approach clear glass as the
  mean free path grew.
- **The walk ends at the boundary.** The main loop handles internal
  reflections and its usual roulette tail applies. The old walk had its
  own loop for reflections. An early version stopped after eight and lost
  3 to 7% of the entering light, about 27% at index 2.
- **The endpoint test has a limit.** A long flight may leave a concave
  region and re-enter it before the endpoint. The walk will miss the gap.
  Checking the region once per flight keeps the inner loop cheap.
  Set [`march.interior`](marching.md#flights-inside-scattering-solids) to
  `'march'` to check along the segment and refine the first detected exit.
- **Milky surfaces.** The old skin turned the ray once at the boundary.
  Short flights give the beer foam and the blue Kleinian glass their
  scattering near the surface while preserving the polished reflections.
  In the beer scene the foam field sets the flight length when the ray
  crosses the boundary. The walk holds that value for the whole leg.
- The glow picked up along a leg is integrated against the absorption,
  `e(1-exp(-s d))/s`. Using `e*d` at the leg's starting brightness overcounts
  once `s*d` is not small.

## trace/ambient.glsl

- The last leg to the surface picks up its colour in `stepForward` via `applyMedium`.
  Doing it here as well absorbed twice.

## trace/odeMarch.glsl

- **Measure the path between positions.** Each drift adds the length of
  the segment it traced. At a crossing, count only the part up to the
  last point inside. The second kick changes momentum after the drift,
  so its magnitude times `h` is only an estimate for the next step.
  The `absorbingLens` test checks this with rays from the center of a
  radial lens. Each ray should travel exactly one radius.
- **The spacing for the gradient grows with the step.** Far from a black
  hole the index changes by about 1e-6 across a fixed 0.002 spacing, while
  float32 resolves an index near 1 to about 1e-7. The force came out several
  percent rounding noise, the step controller read that as the force
  changing, and the step never grew: most rays ran out of steps.
- **The step controller.** Bounding the change in the index alone was not
  enough: rays far from the hole landed 5 to 25 pixels off a fine-step
  reference. Watching the change in the force fixed it, and took a typical
  black-hole ray from about 1750 steps to about 180.
- **Halving onto the surface at a crossing.** Without it the overshoot is
  larger than `HIT_TOLERANCE`, the surface is not found, and the refraction at
  the wall is skipped. That showed as concentric rings.
- **The index must not be clamped to 1 at the wall.** Its gradient is taken
  by differences, and a cliff there reads as garbage and bands.

## interact/scatter.glsl

- **No Fresnel at a matched index with zero gloss.** Schlick's grazing term does not vanish
  when the two indices are equal, so running it there painted reflections on
  surfaces that should have none (the rim of the Luneburg lens, a thin sheet).
- **Frosted glass from inside, past the critical angle.** Without the special
  case, light the frost threw into a steep angle inside the glass could never
  be scattered back out.
- **Push off along the normal.** At grazing angles a step along the ray
  barely clears the surface. Hitting it again gave marched glass a dark rim.
  At normal incidence that same step can skip the far face of a thin slab.
  Every surface bounce now starts `7 * GEO_EPS` along the outgoing normal,
  including bounces after a subsurface walk. Smaller pushes gave more
  immediate repeat hits in the glass gyroid. Larger pushes can skip thin
  features, especially in fractals like `kleinianLimit`.
- The chances of the three events are their shares of the light, so dividing
  by a chance here would count that light twice.

## interact/aimLights.glsl

[lightSampling.glsl](../glsl/tracer/interact/lightSampling.glsl) holds the
geometry of a single lamp. [aimLights.glsl](../glsl/tracer/interact/aimLights.glsl)
chooses a lamp and computes the mixture weight. Each kind supplies its
own count and a lookup returning a `SphereLight` or `QuadLight`. The generator
builds these tables from `lights`. A room panel is sampled as a quad.
The usual bulb or filament is an SDF in `objects` and emits on a hit,
independently of the aiming tables.

A diffuse bounce has an ordinary cosine-weighted direction available.
`sampleDiffuse` returns one direction and its weight. With aiming off, or
with no sphere or quad lights, the weight is one.

- **Tint, then roulette, then aim.** A ray aimed at a small bright lamp might
  get weight 0.03. If roulette saw that weight immediately it would kill about
  97% of the rays aimed at the lamp, undoing much of the noise reduction.
- **One origin.** Move off the surface along the normal. Draw the direction
  and evaluate its density from that same point. Only then advance along the
  chosen ray. Advancing along the original diffuse direction first would make
  the apparent size and position of the light depend on a discarded draw.
- **One mixture.** Half the time we try a uniformly chosen lamp. A sphere
  samples its cone uniformly. A quad samples its area uniformly. Average
  over every lamp whose footprint contains the direction, dividing by
  the total lamp count. A lamp wholly behind the surface or with zero
  projected area contributes the cosine density instead. Sample a lamp
  crossing the horizon in full and give downward directions zero weight.
- **One weight.** Divide the original cosine density by the density of the
  mixture. This also works when the path curves and aiming straight at the
  light is a poor guess.

Why sum over every lamp? Write `c` for the cosine density and `q_i`
for lamp i's proposal, including its fallback. Given a uniformly chosen
lamp i, the direction has density `m_i = (c + q_i)/2`. Averaging over
the lamp choice gives `m = mean(m_i)`. Either `c/m_i` or `c/m` is an
unbiased weight. For a fixed direction, lamp i was selected with
conditional probability `m_i / sum(m_j)`. Averaging `c/m_i` with those
probabilities gives exactly `c/m`. This removes the variance due to the
lamp choice while tracing the same single ray.

For a cone of half-angle α, the cap height is
`h = 1 − cos(α) = sin²(α) / (1 + cos(α))`. The second form stays accurate
for small lights. The cap covers `2πh` steradians. For two unit directions,
the squared distance between their tips is twice the cap height at their
separation angle. This gives a membership test without padding the cone.
The `tinyCones` test covers a pair of cones whose cosines round to one.

For a quad, sample `centre + a*u + b*v` with independent uniform
`a,b` in [−1,1]. The full area vector is `4*cross(u,v)`. At distance
`t` along a unit direction `d`, the density per steradian is
`t² / (4*abs(dot(d,cross(u,v))))` inside the footprint and zero outside.
Both visibility and sampling use the same skew parallelogram test.
The energy cases `aimedPanel` and `mixedLights` exercise the two
kinds of lights under a white sky.

## interact/roulette.glsl

- **Every survivor gets the reciprocal of its survival probability.** The
  old cutoff at 0.001 left the dimmest survivors uncompensated. A draw in
  [0, 1) survives exactly when it is below the probability, so zero weight
  always stops before division. The `roulette` energy case forces both a
  rare survivor and a zero draw.

- **The survival chance in `roulette` is capped at 1.** Dividing by a chance
  above 1 deletes light. That was invisible while the light stayed below 1,
  but spectral tints start near 4 in their strongest channel, so every
  spectral path lost most of its weight at its first roulette.

## interact/updatePath.glsl

- Collect surface emission before `scatter()`. The tint and sampling weight
  apply only to the light found after leaving that surface.

## interact/material.glsl

- **Defaults are built with constructors.** Writing the fields of a struct
  inside an uninitialized struct, through an `inout` parameter, miscompiled
  on some drivers and left garbage in the fields.

## rays/spectral.glsl

- **The shift scales with the index minus 1.** A constant shift pushed the
  red end of plain diffuse materials below an index of 1; Fresnel then found
  total internal reflection that was not there, and the diffuse colour washed
  out. The factor of 2 keeps glass of index 1.5 looking as it did with the
  constant shift, so the prism scene (1.52) did not change.
- With spectral off, no extra random number is drawn, so the image is the
  same as it was before spectral existed.

## interact/sky.glsl

The shader interpolates two linear RGB colors using the vertical component
of the escaping ray. A solid sky has equal endpoints. Sky Intensity scales
the light before it enters the path, so changing it restarts accumulation.

## math/random.glsl

- PCG replaced a chain of hashes on a seed that was linear in the pixel and
  frame, where some pixel and frame combinations collided.
- `randomFloat` uses the top 24 bits, so its result is exactly representable
  and never rounds up to 1.
- **Low-discrepancy sampling was added in September 2026 and removed in
  December 2026.** Scrambled Sobol sequences (Burley, "Practical Hash-based
  Owen Scrambling") fed four choices: the sub-pixel jitter, the point on the
  lens, the first diffuse direction, and the first event with the wavelength.
  A test against the plain random stream, on seven scenes at 16 to 1,024
  frames, found the error lower by 0 to 4% in general (3 to 7% on edge pixels
  alone), and by 10% for a prism at 16 frames, fading to 1% by 1,024. The
  frame rate was the same. Most of the noise comes from later bounces, which
  it never touched. It cost about 60 lines and a first-hit branch in
  `scatter`, so it went. The commit that removed it has the code.

## rays/camera.glsl

- **Tiled HD rendering was removed in December 2026.** An image larger than
  one buffer used to be rendered as a square grid of tiles and stitched. The
  shader carried the tile in the camera's `Film` (a `tilePixel` mapping) and
  in the random seed, so tiles did not repeat each other's noise. A big render
  is now one image (`js/BigRender.js`), limited by memory to about 4,000
  pixels on a side. Two things to know if tiles ever come back: the tile's row
  and column must be computed with rounding (`sqrt` and `floor(fract(...))`
  can land a hair below a whole number on some GPUs, which rendered one tile
  twice and another never), and the jitter must go on before the tile mapping
  or it becomes a blur.

## rays/physics.glsl

- `vRefract` returns the reflected ray under total internal reflection.
  Callers normally never reach that, because Fresnel sends such rays to the
  reflect branch first.

## trace/debugPass.glsl

- In the bound-shell view, exact surfaces are shown flat. Shading them needs
  the gradient of the marched sdf, which is constant at such a hit in a scene
  with no bounded objects, and normalising zero painted the whole screen.
