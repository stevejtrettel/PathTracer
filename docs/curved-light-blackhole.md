# Curved light: black holes & bounded graded-index media

How the ODE marcher ([glsl/tracer/trace/odeMarch.glsl](../glsl/tracer/trace/odeMarch.glsl))
bends light, and the **one contract** every variable-index medium follows. Two demo
scenes exercise it: `scenes/blackhole` (a black hole inside a large sphere of graded
index) and `scenes/blackholeCube` (a black hole's optics packed into a real block of
glass). `scenes/luneburg` is the same contract at lower strength.

## Majumdar–Papapetrou

A Majumdar–Papapetrou black hole (extremal, charge = mass — the case where several
holes sit in static equilibrium) has metric

    ds² = −U⁻² dt² + U² dl²,     U = 1 + Σ Mᵢ / |r − rᵢ|

Null rays satisfy `−U⁻²dt² + U²dl² = 0`, i.e. `dt = U²·dl`. By Fermat, light in the
scene behaves as if traveling through a medium of refractive index

    **n(r) = U² = (1 + Σ Mᵢ/rᵢ)²**

Properties we rely on:
- `n → 1` as `r → ∞` — asymptotically flat, which the Hamiltonian marcher requires.
- `n → ∞` at each `rᵢ` — the event horizon is a **point** in these coordinates.
- The force `n·∇n` is computed by central differences inside `odeMarch`, so a scene
  only supplies the index `indexFieldOf(region, p)`; it never hand-derives a geodesic
  equation.

(The reference repo `charged-blackholes` integrates the ray-direction directly with
`U = M/R` and no `+1`; that is a different parametrization. Our Fermat/Hamiltonian
path *needs* the `+1` so that `n → 1` at infinity. Don't copy the `+1`-less `U`.)

## Schwarzschild and the photon sphere

The [Schwarzschild scene](../scenes/schwarzschild/src/scene.js) uses the same
camera and chart as [blackhole](../scenes/blackhole/src/scene.js). Compare them
at equal mass. At zero mass the grid looks the same in both.

The [Schwarzschild helper](../scenes/shared/optics/schwarzschild.js) returns
a graded-index material. In isotropic coordinates with G = c = 1, write
`u = M/(2r)`. Outside the horizon at `r = M/2`, the optical index is

    n(r) = (1 + u)³ / (1 − u)

The helper caps u at 0.95 to keep gradient samples finite. The marcher
already captures rays at n > 50, well before they reach this cap.

For a spherical index the impact parameter `b = n(r) r sin(θ)` stays constant
along a ray, with θ measured from the radial direction. The minimum of
`r n(r)` gives the critical impact parameter `3√3 M`. It occurs at
`r = (1 + √3/2) M`, which corresponds to the familiar areal radius
`R = r(1 + u)² = 3M`. The shadow's angular radius for a static camera at
isotropic distance d is `asin(3√3 M / (d n(d)))`.

In [Photon sphere](../scenes/photonSphere/src/scene.js) the radius control
is a multiple of this isotropic orbit radius. The shell and surrounding
space have identical indices, so there is no reflection at the shell.
Rays near the critical orbit can spend longer in the emitting volume.
Even captured rays collect light on the near side before falling in.
[Nested shells](../scenes/photonShells/src/scene.js) separates the contributions
of two volumes by color.

These scenes use uniform emission per unit of curved coordinate distance.
They model the light paths without gravitational redshift or a plasma model.
The finite march budget limits the number of turns close to the orbit.

### Three paperweights

The [map comparison](../scenes/blackholeTrio/src/scene.js) puts uniform glass,
a single Majumdar–Papapetrou hole and a Schwarzschild hole side by side, in
that order. The two holes share the Mass control. Each unit sphere uses
`1.5 n(r)/n(1)` so the air meets the same glass index at every rim. A constant
factor leaves the interior ray curves unchanged.

For isolated holes of equal mass seen from the same large distance D, the
angular radius is approximately `b_crit/D`. In areal radius R the critical
impact parameter is the exterior minimum of `R/sqrt(1 - 2M/R + Q²/R²)`.
This gives `4M` for a single MP hole (extremal Reissner–Nordström, |Q| = M)
and `3√3 M` for Schwarzschild (Q = 0). The ratio is 1.299. This compares
angles on the observer's sky, independent of the choice of radial coordinate.
See [Perlick and Tsupko, equation (36)](https://arxiv.org/abs/2105.07101).

In the paperweights each critical impact parameter picks up its own factor
`1.5/n(1)` at the glass boundary, giving a ratio of 1.293 at the default mass.
At the default mass of 0.078, the critical impact parameters in air are
about 0.403 and 0.521 sphere radii. To compare them in the picture, measure
the vertical shadow diameters through their centers. Set Mass to zero to
give all three spheres a uniform index of 1.5.

## Two things that will bite, and their fixes

### 1. Fixed step size explodes near a hole

The leapfrog drift is `r += h·mom` with `|mom| = n`. A **fixed** affine step `h`
makes the *coordinate* jump `h·n`, which blows up as `n → ∞` near a hole — the ray
leaps a huge distance, samples the index at garbage points, and diverges.
Different impact parameters diverge at different radii ⇒ **concentric black rings**.

`odeStepSize` chooses the distance `ds` for each step. The integrator then
uses `h = ds/n` in the leapfrog equations.

1. Start with `ODE_STEP`. On later steps, grow or shrink the estimate by
   up to a factor of two, aiming for a relative change of `ODE_FTOL` (5%)
   in the force `n·∇n`.
2. Limit the estimated change in the index itself to `ODE_DTOL` (5%).
   This keeps steps small in the strong field near a hole.
3. Slow down near the nearest marched surface. This limit bottoms out at
   `ODE_DS_MIN` so the ray can cross the boundary.

Reusing the force keeps the cost to one gradient evaluation per step.
The gradient's central-difference spacing grows with the step (`0.1·ds`,
never below `ODE_GRAD_EPS`): far from a hole `n` changes by only ~1e-6 across a
0.002 stencil, which float32 cannot resolve cleanly, and the rounding noise made
the controller refuse to grow the step (most rays hit `maxMarchSteps`). Bounding the change in `n` alone is not enough: far from the hole `n` barely
changes while the force still falls off like 1/r², and with only the last two
limits rays landed 5–25 px off a fine-step reference.

Measured against a fine-step reference (JS port of the marcher, Sep 2026): a
`blackhole` ray took ~1750 steps at the old fixed 0.03 cap — nearly all of them
walking the ~55 units to the far wall — and ~180 with the controller, at equal or
better accuracy (float32 emulation: 99% of exit directions within 1.2 px vs
2.3 px before). `luneburg` went 158 → 66 steps and got more accurate;
`blackholeCube` 93 → 54. On the GPU (640×480, 257 frames) `blackhole` went
18.1 s → 5.9 s (the harness's frame-rate floor) and `blackholeMulti` 36.2 s →
8.5 s, with images the same by eye.

### 2. Capture

When `n > ODE_CAPTURE`, the marcher terminates the ray and retains any light
already collected. For a single MP hole this occurs at
`r < M/(√ODE_CAPTURE − 1)`. In the grid scenes these rays never reach the
bright walls, so the shadow is black. Adaptive steps keep rays from leaping
over the capture region.

## The bounded-medium contract

Every curved medium is a region of the scene: an object whose material has a
position-dependent index. The field may extend beyond the region, but the region
decides where light curves. Three pieces:

1. **A smooth index field.** The scene supplies `isMedium(id)` and
   `indexFieldOf(id, p)` ([curved-light-scenegen.md](curved-light-scenegen.md)).
   The index is real-valued a little *past* the boundary. **Never clamp it to 1
   outside.** Clamping makes a value-cliff (the cube wall, `n≈1.3 → 1`) or, when the
   field already reaches 1 at the wall, a slope-kink (Luneburg). Either way
   `odeForce`'s central-difference `∇n` reads a spurious gradient right at the wall,
   which shows as banding and forces tiny adaptive steps.

2. **The region confines the curving.** `odeMarch` follows the ray inside
   `path.region` until the signed field `sdfOf(region, p)` reaches zero, so no
   discontinuity in the index is needed. A black hole that fills the scene is a
   large sphere that contains the camera.

3. **The same field at the surface** (hard-walled media). The boundary refracts
   with the index at the hit instead of a fixed IOR, so Snell's law at the surface
   uses the *same* field as the interior eikonal. This makes the glass cube a
   rigorous physical object (one field governs surface and interior): a
   **transformation-optics analog**, a real dielectric in flat Euclidean space whose
   optics equal a black hole's. A hard wall is an honest, self-consistent truncation
   of a global black hole.

### Luneburg is the same case
`n = √(2 − (r/R)²)` is 1 at the rim and stays real out to `r = R√2`, so it needs no
dynamic wall (IOR-1, seamless exit). It still uses a smooth, unclamped field.

### What a curved ray can and cannot see (two silent contracts)

1. **A bent ray sees only its own medium's boundary.** `odeMarch` follows
   the signed field `sdfOf(region, p)` until it reaches zero. Keep other
   surfaces outside that medium. In the cube and Luneburg scenes, straight
   tracing resumes at the exit and finds the surrounding room.

2. **Very thin shells can be missed.** The marcher locates a crossing by
   bisecting a step whose endpoints have opposite signs. Near a wall the
   surface limit allows a step up to `ODE_DS_MIN`. If that step crosses
   both faces of a shell, the sign can be the same at both ends.

## The demo scenes

| scene | medium | boundary | backdrop |
|---|---|---|---|
| `blackhole` | `n=(1+M/r)²` in a sphere of radius 40 around the camera | glass wall, index within 1% of vacuum | illuminated grid lensed into an Einstein ring |
| `blackholeCube` | `n=(1+M/r)²` in a cube | glass, dynamic-IOR wall + TIR | illuminated grid through the block |
| `luneburg` | `n=√(2−(r/R)²)` in a sphere | IOR-1, seamless | back-lit room |

`mass` is a per-scene knob (black-hole scenes cap it at 0.5 — beyond that the field is
stiff enough that the shadow is all you see). `ODE_FTOL` / `ODE_DTOL` / `ODE_CAPTURE`
are the tuning constants, `#define`-overridable per scene.
