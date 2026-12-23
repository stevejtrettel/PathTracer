# Marching efficiency

How the tracer finds the next surface, and the two levers we have for making it
faster without a spatial hierarchy (BVH). The earlier bounding-volume design
is recorded in [history/bounding-volumes.md](history/bounding-volumes.md).

> TL;DR — the marcher is over-relaxed sphere tracing with adaptive cone epsilon
> (Keinert et al. 2014), in [raymarch.glsl](../glsl/tracer/trace/raymarch.glsl).
> It replaced a fixed 0.9-under-relaxed march: same geometry, fewer steps. Its two
> constants (`MARCH_RELAX`, `MARCH_CONE`) are set in `constants.glsl`, not knobs.

## The cost model

Every primary and bounce ray costs roughly

```
cost(ray)  ≈  (# march steps)  ×  (cost of one sdf_Scene eval)
```

These are two independent levers:

- **Cheaper steps** — `sdf_Scene` is a `min` over the scene's objects, and each
  bounded object skips its (possibly expensive) real SDF when the ray is outside
  its `bound()` (see [generator.md](generator.md#2--what-a-scenes-glsl-is)). This is what a
  BVH would also attack — but only helps when the per-step cost is dominated by
  *object count*. Our scenes are typically **one hard hero field** (a fractal, an
  algebraic variety, a Kleinian limit set), so there is no object-count factor to
  collapse: a BVH would buy almost nothing. That is why we don't have one.

- **Fewer steps** — this is where the leverage is, and it lives entirely in the
  march loop ([glsl/tracer/trace/raymarch.glsl](../glsl/tracer/trace/raymarch.glsl)).

For a straight ray, `traceStop()` takes the nearest exact hit among the
lights and environment. It saves the environment ID if one wins. Then `raymarch()`
searches the SDF up to that distance. If both miss, the result is `maxDist`.

**The stop must only be taken off the SAFE sphere.** An over-relaxed step is a
speculative guess — its skip-guard (the overshot overlap test) runs on the *next*
sample. Exiting "analytic surface first" because the relaxed step crossed the stop
skips that validation, and a marched surface sitting just in front of an analytic
one gets silently dropped (a glass resting on the floor loses its whole bottom band
at grazing camera angles — found July 2026 in the cocktail/bottle scenes). The
marcher therefore exits on `t + radius >= stopDist` (radius is a true lower bound,
so nothing marched can precede the stop), and a relaxed step that would cross the
stop is clamped back to the plain full step.

## Reading a march result

Both `raymarch` and `raytrace` return a `MarchResult`. Its `steps` field
counts distance-field evaluations. Read `status` before using `distance`.

| Status | Meaning of `distance` | What the renderer does |
|---|---|---|
| `MARCH_HIT` | Estimated distance to a surface in the field | Look up the surface at the hit |
| `MARCH_CLEAR` | Distance to the nearest analytic stop or the sky | Use the lamp, backdrop or sky |
| `MARCH_EXHAUSTED` | Distance reached by the last, unverified step | End the path and keep the radiance already collected |

Two rays can report the same distance and step count with different
outcomes. Imagine a single step with a stop at 1.2. A safe radius of 2
proves the ray clear. A safe radius of 1 permits a speculative step to
1.2, but the marcher needs another sample to check for a crossing.
Treating that second ray as clear could expose a lamp behind a blocker.

Each new straight flight after a scattering event in fog gets its own
result. Only a clear flight can keep the analytic stop's environment ID.
Ending a path early can darken a scene with a very small step budget.
Use the cost heatmap to locate these rays and increase `march.maxSteps`
or improve the distance estimate if they are common.

## The marcher

`raymarch()` is over-relaxed sphere tracing with adaptive cone epsilon — two
orthogonal step-count improvements over a plain sphere trace, tuned by the two
constants in `glsl/tracer/constants.glsl`:

```glsl
const float MARCH_RELAX = 1.2;    // over-relaxation ω
const float MARCH_CONE  = 0.005;  // cone-epsilon growth per unit distance
```

**Adaptive cone epsilon** (`MARCH_CONE`). The hit tolerance grows with distance:

```
eps = EPSILON * (1 + MARCH_CONE * t)
```

A surface far from the camera projects to less than a pixel, so resolving it to
the absolute `EPSILON` (0.001 world units) just burns convergence steps for a
sub-pixel gain. Growing the tolerance with marched distance `t` stops the
geometric crawl on distant geometry. It is invisible to the eye and, because it
only reads the returned scalar distance, is **geometry-neutral** (safe under any
`flow()`, Euclidean or not). `MARCH_CONE = 0` recovers the fixed `EPSILON`.

**Over-relaxed sphere tracing** (`MARCH_RELAX` = ω). Instead of stepping by the
unbounding radius `r`, step by `ω·r`:

- `ω = 1` — the plain conservative full step. Safe on true distance fields.
- `ω ∈ (1, 2)` — **over-steps**. Faster, but an over-step can skip a thin
  surface, so it is guarded by the *enhanced sphere tracing* fallback
  (Keinert, Innmann, Süßmuth, Stamminger, *Enhanced Sphere Tracing*, 2014):

  > An over-step from a sphere of radius `r_prev` is valid only if the new
  > unbounding sphere reaches back far enough to **overlap** it, i.e.
  > `step < r_prev + radius`. A sheet can lie exactly where two spheres
  > touch. If the overlap is within the rounding margin, back up to the
  > previous sphere's edge. This argument depends on both radii being
  > conservative distance estimates.

  The margin includes `1e-6 * step` for step arithmetic and
  `2.4e-7 * dot(abs(ray.pos), abs(ray.dir))` for updating the position.
  The second term allows about two float32 machine epsilons per coordinate,
  weighted by the ray direction. For example, a short step from
  $z=4.99976015$ across a sheet at $z=5$ can round forward by more than
  the entire step-relative margin. The measured radii then suggest an
  overlap even though the ray crossed the sheet.

- `ω < 1` — **under-relaxes**: the safe direction for DE fields that overestimate
  distance (varieties, fractals). At `ω = 0.9, MARCH_CONE = 0` the marcher
  reproduces the old fixed-`0.9` march step-for-step — the correctness anchor
  used when validating the switch.

`ω = 1.2` is the tuned default: over-stepping enough to matter while keeping the
overlap fallback active, which held geometry-identical across every family in the
library (fractals, algebraic varieties, varieties-in-glass, Kleinian gaskets).
Retune it in the file if you add a scene with a pathological field.

Take the absolute value of each region's distance **before** taking the
minimum. Two units inside glass and 0.1 units from a sheet, the safe radius
is 0.1. Taking the signed minimum first would give −2 and hide the sheet.
The same straight march works on either side of a wall.

> **Non-Euclidean caveat.** The overlap fallback assumes Euclidean ball geometry
> along a straight ray. It is exact for the current straight-line `flow()`. A
> future curved-geodesic space should set `ω ≤ 1` (pure under-relaxation, no
> overlap assumption) or re-derive the invariant for the metric. Adaptive cone
> epsilon has no such assumption and is always safe.

## Measuring cost

Two views use the step count and hit position from the same `raymarch()`
that traces the image.

- **Cost heatmap (mode 3)** shows brighter colors where the ray took more
  steps. Magenta marks every exhausted primary march, even if its last
  step reached the sky cutoff.
- **Distance estimate quality (mode 4)** shows green where the gradient
  magnitude is close to one. Red means it is far from one in either
  direction. Exact intersections are green.

The default limit is 2000 steps per march. Before lowering `march.maxSteps`
for a scene, check the heatmap near silhouettes and grazing rays.

## History

The over-relaxed marcher replaced a fixed `step = 0.9·|sdf|` sphere trace (the
`0.9` under-relaxed every step to stay safe on DE fields that overestimate
distance — a ~10% tax on every ray, everywhere). It first shipped behind a live
`uMarchMode` toggle (classic vs enhanced, with `marchRelax`/`marchCone` knobs) so
it could be A/B-validated against the frozen reference per scene. Once confirmed a
uniform, geometry-identical win — same images across fractals, varieties,
varieties-in-glass, and Kleinian gaskets, fewer march steps everywhere — the
classic marcher and the knobs were removed and the enhanced constants baked in.
The pre-switch render-test screenshots (local, untracked — `render-tests/*.png`)
still matched, so they doubled as the reference; the old marcher lives in git
history if ever needed.

---

## Flights inside scattering solids

The scene chooses how to find the first boundary between the start of a
flight and its sampled scattering point. For a porous or concave solid use

```js
march: {interior: 'march'}
```

- `'endpoint'` (default) tests the end of the flight and bisects if it lies
  outside. This works for convex regions. A flight across a hole can land
  back inside, and bisection across several crossings can find a later exit.
- `'march'` checks along the flight in order. It costs extra field evaluations
  and needs a useful distance estimate **inside** the solid. A hollow ball
  counts as concave here, even if its outer shape is convex.

The shader selects the method at compile time for all scattering solids.
[firstBoundary](../glsl/tracer/trace/firstBoundary.glsl) shortens the
flight on a hit. Both methods use the same scattering and absorption in
[mediumWalk](../glsl/tracer/trace/mediumWalk.glsl).

For a region with nested children the signed field is the maximum of the
parent field and the negated child fields. The interior march steps by the
magnitude of this field, with a minimum step of `GEO_EPS/16` for progress.
It refines a crossing by bisection. If it stalls or reaches 256 steps, it
uses the endpoint test on the remaining segment. Small gaps, overestimated
distances and the initial surface offset can still cause missed crossings.

## Per-scene marching constants (July 2026)

A scene can set `march: {epsilon, normalEpsilon, maxDist, maxSteps}`.
The shader builder writes these as `EPSILON`, `NORMAL_EPS`, `maxDist`
and `maxMarchSteps`. The remaining constants live in
`glsl/tracer/constants.glsl`.

The marcher uses `epsilon` to find the surface. The normal estimator samples
four points at radius `normalEpsilon` around the hit. Its default is 0.0002.
A smaller radius can keep the samples on the same feature when tracing thin
geometry, but too small a radius loses precision in the differences.

Surface lookup needs to allow for the widest march tolerance, the
offset toward the incoming side, and a 20% safety margin.

```glsl
const float HIT_TOLERANCE = 1.2*GEO_EPS*(2. + MARCH_CONE*maxDist);
```

Here `GEO_EPS` is `max(EPSILON, 0.00002)`. At the defaults the formula gives
`1.2*0.001*(2 + 0.005*100) = 0.003`.
