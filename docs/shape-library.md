# The shape library

`glsl/library/shapes/` is the library scenes draw their shapes from. This file says
how it is organised, how a shape file is written, and what is worth knowing
about particular files. Using a shape in a scene:
[scene-authoring.md](scene-authoring.md) §3. How the generator reads these
files: [generator.md](generator.md) §5.

The library was moved here from an older one (`glsl/objects/`) in the summer
of 2026. The plan for that move, stage by stage, is
[history/shape-library-migration.md](history/shape-library-migration.md).

---

## 1 · One shared library

[The include list](../glsl/library/library.glsl) puts math, shapes, modifiers
and material functions ahead of every scene. The GLSL compiler can eliminate
unused functions. Handwritten GLSL and generated scenes see the same names.

### Why we include the whole library

We compared the old per-scene selection of GLSL functions with including
the shared library in full. On an Apple M5 using ANGLE's Metal backend,
the larger input translated to almost the same amount of shader code.
The median extra compile time was **5.6 ms** across 31 paired scenes.
That was small enough to remove dependency scanning from the generator.

| Measurement | Selected functions, median | Full library, median | Median change within a scene |
|---|---:|---:|---:|
| GLSL source length, characters | 53,294 | 183,041 | +130,494 |
| Translated shader length, characters | 87,302 | 87,356 | +37 |
| Compile time, ms | 136.9 | 140.4 | +5.6 |

The last column takes each scene's difference first. The
[paired measurements](history/glsl-library-benchmark.csv) come from the
December 2026 experiment behind commit `dc1cf466` (variants 0 and 5).
Only scenes with both measurements are included. Individual timing changes
ranged from −27.2 to +28.8 ms, so treat the timings as approximate.

Translated source length is evidence that the compiler discarded unused
code. It doesn't measure GPU instructions or rendering speed. Recheck
compile time if the library grows substantially or another backend makes
shader startup slow.

### Adding functions

A shape can use any function defined earlier in the list. To add a shared
file, put its `#include` after its dependencies and before its callers.
Run `npm test` to catch missing and duplicate entries. The catalogue reads
the signatures in `sdf/` to build `lib` and the pairs in `trace/` to
build `trace`. Each catalogue has its own constructors.

For one scene, put a file beside `scene.js` and pass its text to
`shapes(source)`. The generator includes that source once when you use a
shape from it. Give local functions distinct names, including any helpers
you copy from the library.

[Equations](varieties.md) in `shapes/varieties/` are inputs to the equation
compiler. Only the formulas a scene uses produce evaluators. The dual number
and curvature helpers are shared by every shader.

---

## 2 · The tree

For the division between shared calculations, a particular distance field
and a family of views, see [where a formula belongs](geometry-audit.md#where-a-formula-belongs).

```
glsl/library/math/        available in every scene
                  dualNumbers.glsl first derivatives
                  curvature.glsl second derivatives and surface geometry
                  complex.glsl  cMul, cDiv, cConj, cPow, cArg
                  surfaces.glsl conformal charts and stereographic projection
                  poincare.glsl ball, upper half-space and hyperboloid
                  hyperbolicPlane.glsl disk, band, lines and reflection triangles
                  coxeter.glsl  honeycomb chambers and boundary tilings
                  descartes.glsl tangent circles and spheres, power and replacement
                  apollonian.glsl cube folds, inversion orbit and axis distances
                  cubicInversion.glsl depth in the image of a cube corner ball
                  polyhedra.glsl shared reflection chamber and part selection

glsl/library/shapes/
  profiles.glsl   plane curves and filled shapes, always compiled

  trace/          exact ray hits and direct normals for lights and environments
                  ball box halfSpace room roomPanel cove quad
  varieties/      equations for the variety compiler
  variety.glsl    the distance estimate every variety uses

  ops/            always compiled; holds no shapes: the operators
                  smooth.glsl   opSmoothUnion / Intersect / Subtract, opSubtract, opOnion, opExtrusion
                  fold.glsl     opSym* opRep opRepLim opRadial* opElongate opTwist opRevolution opBend opTwistedExtrusion
                  inversion.glsl opInvert opInvertDistance
                  curve.glsl    opCurveTube

  sdf/            subject distance fields
    primitives/   box ball halfSpace cylinder cone torus triangle capsule
                  ellipsoid boxFrame line doubleCone
    objects/      gem bottle bottleTorus cocktailGlass pint
                  filledBottle filledCocktailGlass filledPint
    topology/     costa enneper kleinBottle mobiusBand hopfFiber
                  milnorBinding milnorPages torusKnot ribbonKnot cabledKnot
    polytopes/    tetrahedron octahedron dodecahedron icosahedron
                  reflectionPolyhedron polytope4D
    hyperbolic/   hypPolyhedron idealOctahedron hypDod hypCoxCube
                  hypBall hypTube hypCapsule hypIdealTube horoball hypHalfSpace
    fractals/     apollonian dynamics kleinian menger
                  descartes soddy soddyLimit
    tilings/      lattice planeTiling honeycomb
```

Within `sdf/`, look in `objects/` for physical objects and `topology/` for knots, surfaces
and fibrations. The four dedicated Platonic solids live with the reflection
construction in `polytopes/`. For a cube use `lib.box` with equal half sizes.
Individual Poincaré ball shapes live in `hyperbolic/`. Look in `tilings/` for
the Euclidean lattice, hyperbolic plane tilings and Coxeter honeycombs.

Names must be unique within each catalogue. The same name in both is fine.
For example, [the subject ball](../glsl/library/shapes/sdf/primitives/ball.glsl)
provides `lib.ball`. [The lamp ball](../glsl/library/shapes/trace/ball.glsl)
provides `trace.ball`. They have independent signatures and implementations.

---

See [Apollonian packings](apollonian-packings.md) for tangent disks, spheres
and sections through the residual set.

See [reflection polyhedra and the Poincaré ball](reflections-and-poincare.md)
for the chamber construction, parts, and hyperbolic operators.

### Using a 2D profile

[profiles.glsl](../glsl/library/shapes/profiles.glsl) works in the plane of a
cross-section. For example, spin a thick circular arc around the y axis
to make a bowl. The arc opens toward +x in its own plane, so we point
that axis down the bowl and use radial distance for the other coordinate.

```glsl
float bowlDistance(vec3 p){
    vec2 q = opRevolution(p, 0.0);
    return sdArc2D(vec2(-q.y, q.x), 0.91, 1.66) - 0.045;
}
```

| Profile | Convention |
| --- | --- |
| `sdSegment2D(p, a, b)` | Unsigned distance to a finite segment |
| `sdArc2D(p, radius, halfAngle)` | Unsigned distance to an arc centred on +x, half-angle in radians from 0 to π |
| `sdCircle2D(p, radius)` | Disk centred at the origin |
| `sdBox2D(p, halfSize[, rounding])` | Centred rectangle, rounding keeps the outer dimensions |
| `sdTriangle2D(p, a, b, c)` | Three vertices in either order around the boundary |
| `sdPolygon2D(p, sides, radius)` | Regular polygon with a face toward +x, integer side count ≥ 3 and radius to the vertices |

The four filled profiles are negative inside. Use `abs(d) - t` for a
wall of thickness `2*t`. Use `opExtrusion(d, p.z, halfDepth, rounding)` to
make a solid. Set `rounding` to zero for sharp rims, as in the JavaScript
default. The old three-argument GLSL overload rounds by 0.028.

## 3 · What a shape file holds

A shape file is plain GLSL. The generator learns what it offers from the
names of its functions; there is no other description to keep in step.

```glsl
// a shape. p is in the shape's own coordinates
float gemDistance(vec3 p, float size){ ... }

// optional: something cheaper that never overestimates the distance
float gemBound(vec3 p, float size){ ... }

// in trace/ only, a required pair for each primitive
float ballTrace(Ray ray, vec3 centre, float radius){ ... }
vec3 ballNormal(vec3 p){ return normalize(p); }

// optional: something a material may ask about a point (which face, which cell)
int roomFaceData(vec3 q, vec3 halfSize){ ... }

// a shape with several regions: one call computes them all
void filledBottleDistance(vec3 p, float baseRadius, float baseHeight, float fill,
                          out float glass, out float liquid){ ... }
```

| name | is |
|---|---|
| `<name>Distance(vec3 p, ...)` | a shape. Returning `float`, it has one region; returning `void` with an `out float` each, several |
| `<name>Bound(vec3 p, ...)` | its bound |
| `<name>Trace(Ray ray, vec3 centre, ...)` | its exact intersection |
| `<name>Normal(vec3 p, ...)` | unit normal at the local hit point |
| `<name><Something>Data(vec3 q, ...)` | something a material may read, under the name `somethingData` ([shape-data.md](shape-data.md)) |
| `op<Verb>(...)` | a shape operator or surface modifier |
| `sd<Name>2D(...)` | a plane profile in `profiles.glsl` |
| `<name>_helper(...)` | a helper prefixed to avoid name collisions |

- For a subject, add `<name>Distance` under `sdf/`. Scene-local
  `shapes(source)` also reads distance fields.
- To extend the lighting library, add `<name>Trace` and `<name>Normal`
  together under `trace/` and include the file in `library.glsl`. Compute
  the unit normal directly at the local hit point. See [quad.glsl](../glsl/library/shapes/trace/quad.glsl)
  and [the studio presets](../js/presets/studio.js).
- Each entry point defines its own named parameters. Helpers may take a
  subset in any order. Names and types must match.

- The regions of a shape are listed inner to outer, like the objects of a
  scene. The first owns a wall two of them share.
- A file may hold several shapes. `bottle.glsl` offers `bottle` and
  `filledBottle`.
- Any other function in the file is a helper. A function named `...Distance`
  whose first parameter is not a point (`varietyDistance(vec4 data)`) is
  one too.
- A parameter is a `float`, an `int` or a vector. A scene gives each by name.

`glsl/tracer/` is the tracer and is always compiled; it owns `smin`, `smax`,
the rotations and the noise. A shape file may call the tracer. The tracer
never calls a shape file.

### Primitive dimensions

Measure a centered solid from its center to the outside. Use a radius
for a circular cross-section, `halfSize` for a box and `halfHeight` or
`halfDepth` along one axis. Rounding a primitive cuts into its corners
and preserves the outside dimensions. The separate shape operation
`.round(r)` offsets a field outward.

| Primitive | Converting an older scene |
|---|---|
| `cylinder` | Set `halfHeight` to the old `height + rounded`, and rename `rounded` to `rounding`. In GLSL add the old fourth argument to the third. |
| `cone`, `doubleCone` | Rename `height` to `halfHeight`. The ends are at ±halfHeight on y. |
| `triangle` | Rename `side` to `radius` (centroid to vertex) and `thickness` to `halfDepth` on z. |
| `boxFrame` | Rename `edge` to `halfThickness`. The strut is twice that width. |

Use a cylinder rounding radius between zero and the smaller of its radius
and half-height. Existing composite glassware keeps its own proportions.

`cylinderSlab` returns `max(radial, axial)`,
which is exact inside and an underestimate outside the rim; `cylinderDistance`
is the exact rounded cylinder. Both are safe as bounds, but they give
different numbers, and the glassware's bounds are built on the slab.

---

## 4 · Adding a shape

A biconvex lens is the overlap of two equal balls. Put their centres
at ±offset on the z axis. In the upper half, the lower ball is always
farther away. In the lower half the roles reverse. Folding z lets one
sphere evaluation do the work of both.

```glsl
// Use 0 <= offset < radius. The equator lies in the xy plane.
float lensDistance(vec3 p, float radius, float offset){
    p.z = abs(p.z) + offset;
    return length(p) - radius;
}
```

Save that function as `lens.glsl` beside a scene and use it immediately.

```js
import {shapes} from '../../../js/scenegen/index.js';
import source from './lens.glsl?raw';

const {lens} = shapes(source);
const glassShape = lens({radius: 1.2, offset: 0.7});
```

To share the shape across the whole library, put the file in
`glsl/library/shapes/sdf/` under its family and include it in
[library.glsl](../glsl/library/library.glsl). The catalogue now supplies
`lib.lens({radius, offset})` from the same signature.

The lens is already as cheap to evaluate as a bounding sphere. Save
`<name>Bound` for shapes where it skips work. For the lens, useful checks
are the axial tip at `z = radius - offset` and the equatorial radius
`sqrt(radius*radius - offset*offset)`. At the rim this field can
underestimate the true exterior distance, which is safe for marching.

---

## 5 · Worth knowing about particular files

**[Enneper](../glsl/library/shapes/sdf/topology/enneper.glsl)** gives a
two-sided sheet. Use `lib.enneper({size: 1})` with a finite clip. For two
finishes that follow the sheet across its double curves, see the
[portrait](../scenes/enneper/src/scene.js) and the
[construction](minimal-surfaces.md#3-enneper-surface).

The Möbius band uses a strip. The [square trefoil](../scenes/trefoil/src/trefoil.glsl)
uses two opposite squares that trade places after one lap.

**[Torus knots and cables](../glsl/library/shapes/sdf/topology/torusKnot.glsl)** start
with two circles in the 3-sphere. Wind around both at constant speeds and
project stereographically. The curve crosses the torus meridians at the
same angle on the inner and outer bends.

The shader works backwards. One circle gives the angle around y. In the
plane of the other, undo the twist and fold the strands onto a single disk.
The `h*h` term corrects for a tube of radius `h`. Rescaling the two axes
makes the disk approximately round. For cables, repeat the twist and fold
inside that disk.

- [`lib.torusKnot`](../scenes/torusKnots/src/scene.js) takes `ringRadius`,
  `orbitRadius`, `turns`, `twists` and `tubeRadius`. The first two are the
  major and minor radii of the torus. Use `ringRadius > orbitRadius > 0`.
  The integer pair counts laps about y and trips around the tube. Use
  `turns >= 2` and `abs(twists) >= 2`. Coprime counts give one knot.
  Their greatest common divisor counts the components of a link.
- [`lib.ribbonKnot`](../scenes/ribbonKnot/src/scene.js) sweeps a segment
  from `-halfWidth` to `halfWidth`, rounded with radius `thickness`.
  The segment rotates by `halfTwists` half-turns per lap. On the (3,4)
  knot, one half-turn per lap gives a Möbius band after three laps.
- [`lib.cabledKnot`](../scenes/cabledTrefoil/src/scene.js) replaces
  `tubeRadius` with `bundleRadius`, `wireRadius`, `wires` and `advance`.
  A ring of `wires` disks in the section advances an integer number
  of disk positions per lap about y. `opRadial` folds the ring onto one
  disk, so increasing the wire count adds no loop over wires.
  For a trefoil with 23 disks, `advance = 70` gives three full twists and
  one extra position per lap. After two laps a wire returns two positions
  over. Repeating that step visits all 23 before closing. With `advance = 69`
  the same profile makes 23 separate loops.

Keep the tube thin enough that distinct passes have clearance. For cables,
allow for `bundleRadius + wireRadius` and keep
`wireRadius < bundleRadius * sin(PI / wires)` so adjacent disks fit.
The distance is approximate. The march steps are tuned to these examples,
so check tight bends when increasing the radii or winding counts.

**[`lib.hopfFiber`](../glsl/library/shapes/sdf/topology/hopfFiber.glsl)** takes a unit
vector `point` on S² and an angular `radius` in S³. Inverse stereographic
projection lifts the sample to S³. Half the angle from its Hopf image to
`point` is the spherical distance to the fiber. Subtract the radius there,
so the tube appears thicker where projection magnifies it. The north pole
`[0,1,0]` gives the unit circle in the xz plane and the south pole gives
the y axis. The [example](../scenes/hopfFibers/src/scene.js) lifts nine
points at latitude 30°.

For the march step, put `L(p) = sqrt(1 + dot(p,p))`. If the spherical
distance between the lifts of p and q is d, then
`length(p-q) = L(p)*L(q)*sin(d/2)`. Using
`L(q) >= L(p) - length(p-q)` gives the lower bound in the shader.

**[Complex dynamics](complex-dynamics.md)** covers the quadratic family,
Newton basins and the implicit `juliaStack` shape. Its `parameterData`
gives the complex parameter at the hit height.

**[Milnor open books](../glsl/library/shapes/sdf/topology/milnor.glsl)** use a single
complex polynomial for the binding, pages and their colours. Import
[`milnor`](../js/presets/milnor.js) from the presets.

```js
const book = milnor(2, 3);
const binding = book.binding({radius: 0.1});
const pages = book.pages({count: 3, phase: 0.5});
```

Use the binding as a solid and the pages as a two-sided `surface`.
The [trefoil example](../scenes/openBook/src/scene.js) draws 36 trimmed
pages. To see one complete page up to the gold binding, set Pages to 1,
First page to 0.5 and Page extent to 1. Drag First page to turn the book.
Page extent cuts off the part with larger |F|. A ball also cuts the view at
radius 3.25 because phase zero runs through the projection pole.

The [complex helpers](../glsl/library/math/complex.glsl) take
`vec2(real, imaginary)`. Use ordinary addition, real scaling and
`length(z)`. Vector multiplication is componentwise, so write `cMul(z,w)`
for the product. `cConj(z)` conjugates, `cPow(z,m)` takes a nonnegative
integer power and `cArg(z)` gives radians, choosing zero at the origin.
These are GLSL helpers for shapes and materials. The scalar equation
parser still handles real expressions only.

Inverse stereographic projection sends a point p to the complex pair
`z = (|p|² − 1 + 2i p.z)/(1 + |p|²)` and
`w = 2(p.x + i p.y)/(1 + |p|²)`. Thus |z|² + |w|² = 1.
For integers m,n ≥ 2, take F = zᵐ + wⁿ. Its zero set has
|z|ᵐ = |w|ⁿ and m arg z − n arg w = π modulo 2π. This fixes a torus
and cuts out a link with gcd(m,n) components. The solid |F| ≤ radius
thickens it in the complex plane, so the wire varies in apparent width.
Large levels can change topology. The [link study](../scenes/milnorLinks/src/scene.js)
uses `valueData`, the complex F at a hit, to mark constant phases on
the (2,2), (2,3) and (2,4) tubes.

The pages are inverse images of rays at angles
`phase + pageData/count` in turns. The integer `pageData` starts at 0.
Measure the distance to the closest ray in the complex plane. Behind a
single ray, the nearest point is its endpoint. Using a whole line there
would draw an extra page. The sign orients each sheet locally and can
switch between sheets, so only its magnitude is used for marching.

For a safe step, the squared operator norm of the derivative on the
closed unit ball in C² is m²|z|²ᵐ⁻² + n²|w|²ⁿ⁻² ≤ max(m,n)².
Consequently the distance in the complex plane divided by max(m,n)
bounds the chord to the target from below. Convert this chord to a
Euclidean step with the same stereographic inequality as for Hopf fibers.

[Breathe](../scenes/breathe/src/breathe.glsl) lives alongside its scene.
Its folds and rotations preserve length. The offsets shrink by a factor of
1.5 at each level in the original coordinates, so their lengths sum to at
most twice the offset length. This bounds every phase of the animation.
The scene subtracts an ellipsoid to hollow out the centre.

**The cubic surface** (`scenes/cubicSurface`, `cubicPlane`, `cubic`) is not
in the library and is not a variety. A general cubic's twenty coefficients
are data written by another program. Each scene keeps its shape in files of
its own, where one evaluation of the polynomial feeds every region (the
surface, its lines, the ring).

---

## 6 · Open

- **`polytopes`** beyond the regular 4-polytopes: needs a design.

## 7 · History that used to be in the code comments

Moved here in December 2026, when the comments in `glsl/library/shapes/` were cut down
to what the code does. By file:

- **`glsl/library/modifiers/carve.glsl`.** The carving field is fixed to the sphere lattice. An
  idea not built: let `carve()` take a distance field from the caller (`by:`),
  declared with a Lipschitz constant. Wait for a second carving field.
- **`variety.glsl`.** `varietyShell` once read `abs(dist + inner) - inner -
  outer`, which reached `2*inner + outer` inward, twice the stated inner
  thickness. The generator now calls [`varietyShell`](varieties.md#wall-thickness)
  with the gradient and value together, before the march step is shortened.
- **The platonic solids.** `size` was the inradius until September 2026. A
  regular tetrahedron's circumradius is three inradii, so in a line-up it
  dwarfed the others; `size` became the circumradius for all four.
- **`icosahedron.glsl`, `dodecahedron.glsl`.** Rewritten in the port. The old
  pair used the `fGDF` macros of `objects/basic/gdf.glsl` and was locked to one
  size. The ratio 1.2584086 between circumradius and inradius is the same for
  both solids, and was checked to seven places.
- **`tetrahedron.glsl`.** Rewritten in September 2026. The ported version was a
  tapered max form, too tall to be regular, and overstated distance by 3%.
- **`octahedron.glsl`.** The old file was locked to one size and had a far-field
  cull inside the distance function (`if(length(p) > 1.) return length(p) -
  0.9;`). That was a bound in the wrong place; it became `octahedronBound`,
  which is exact.
- **`doubleCone.glsl`.** The old file fixed a 45° half-angle and a height of 2,
  with the waist at y = 1. It now has parameters and is centred.
- **[Glass gasket](../scenes/shared/packings/gasket.glsl).** The old scene saved `foldOffset` 0.877,
  where 98% of the ball reads as solid, so the port rendered a smooth sphere.
  Two earlier diagnoses blamed the epsilon and then the estimate; the cause
  was the value. The final distance was also missing a division by `radius`.
  The bound was added in the port.
- **`fractals/kleinian.glsl`.** The correction for the sphere inversion used R
  where R² belongs. That is safe for R < 1, which all the presets use (0.8),
  but for R > 1 it overstepped by up to a factor R and left holes
  (kleinianSpiral's knob reaches 3). It is now `max(R, R²)`: the old value at
  R <= 1 and the true one above.
- **`fractals/menger.glsl`, `topology/kleinBottle.glsl`.** The old files divided
  p by `size` and did not scale the distance back, so for size < 1 the march
  could overstep. Menger now works in object units throughout. The
  initial box doubles as its bound. Each subdivision cuts away the
  points with at least two coordinates in the middle third of a cell.
- **`topology/kleinBottle.glsl`.** The side handle's term changes up to 1.545
  times as fast as distance (measured; the script it cited, `audit/distance/klein.mjs`,
  is no longer in the repository). With only
  the overall 0.8 the bottle was at 1.24 and a relaxed march could step through
  a thin wall. Scaling that one term by 0.8 as well brings it to 0.99.
- **`hyperbolic/hypCoxCube.glsl`.** The saved parameter `n = dihedral`
  gives an exterior angle of 2π/n. The interior angle is π − 2π/n.
  The cube is ideal at n = 3 and compact for 3 < n < 4. For example,
  n = 3.6 gives a 72° interior angle, so five cubes meet around an edge.
  The legacy name and formula are preserved for existing scenes.
- **`hyperbolic/hypDod.glsl`.** The old file normalized with 1.618 in place of phi,
  tilting each face by about 8e-6. The port uses exact phi.
  For the full honeycomb, [honeycombMarble](../scenes/honeycombMarble/src/scene.js)
  uses `honeycomb([5, 3, 4], {cut: cutRadius}).skeleton({edges: tubeRadius})`.
  The tube radius is hyperbolic and the cutoff is Euclidean.
- **`polytopes/polytope4D.glsl`.** The old file had two materials and a custom
  `setData`; now it is one region and `partData` says vertex or edge. The old
  fixed bound `length(p) - 2.4` clipped the figure at some spins: for the
  hypercube at vertexRad 0.15 the extent runs from 1.25 at spin -45 to 3.76 at
  spin 0. The spin was a mat3 and is now an axis and an angle.
- **`scenes/trefoil/src/trefoil.glsl`.** The knot now lives beside its demo.
  It reached `0.677*size` in 4M samples, so its bound shrank from `1.9*size`
  to `0.80*size`. A rotation matrix became the equivalent axis swizzle.
- **`varieties/`.** `barthDecic`: the earlier hand-written version squared the
  (2 - φ) coefficient in the last factor and rendered wrongly; the published
  form does not. `sarti`: the dodecic was once its own file, `sarti12.glsl`.
  `escudero`: the reference's `Escudero9_2` is a hand-written affine patch and
  is skipped, since the generator derives the patch. `togliatti`: the
  reference's third variant differs by an overall factor and is skipped.
