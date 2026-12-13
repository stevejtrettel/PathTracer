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

## 1 · Two layers, one rule

The library splits on a line that is already there in the code, but was never
named:

- **Vocabulary** — 2D profiles, the operators (`opSmoothUnion`, `opRepLim`) and
  the handful of primitives used *all the time*: `box`, `cylinder`, `cone`,
  `torus` (called by the library's own content files, so they must always be
  available), plus `ball` and `halfSpace` (in nearly every scene).
- **Content** — a named thing you put in a scene: a gem, a Kleinian limit set, a
  hyperbolic honeycomb, a variety. **And the occasional primitives**: the
  platonic solids, `boxFrame`, `capsule`, `ellipsoid`, `doubleCone`, `triangle`.
  A dodecahedron is a primitive by taxonomy, but nothing is built from one and
  few scenes want one, so every shader should not pay for it.

Those are **two different axes**, and conflating them was an early mistake here.
The FOLDER says what the math is; the vocabulary list says whether every shader
compiles it. So `primitives/` legitimately holds both.

**Content uses vocabulary. Content never uses content.** That is not an
aspiration — it is a measured fact about the library as it stands. A scan of
every file in `glsl/library/shapes/` for references to names defined in any *other*
file there returns **zero cross-file dependencies**. Every edge points out of
the library into the always-compiled layer.

So the rule is:

> **The vocabulary is always compiled. Content is included when a scene names it.**

That is the entire dependency contract, and it needs no mechanism: no `uses`
annotation, no import statement, no topological sort. An author writes a file
and calls any primitive or operator.

This was reached by elimination. A `//@uses <stem>` annotation was designed and
rejected — it restates a dependency the call already expresses, so it can go
stale, and it would need a validator to police it. Deriving the include set by
scanning for referenced-but-undefined identifiers was designed and also
rejected — it is a real mechanism (index, transitive walk, cycle detection,
over-inclusion) built for a graph with no edges. Both were solving a problem
that only exists if the vocabulary is on-demand.

**If a content file ever genuinely needs another content file, promote the
shared math into the vocabulary.** That is the escape hatch, and it is a good
forcing function: it is exactly the moment you want to notice that two models
share geometry.

**A shape kept beside a scene is the one thing that may call content**
(`shapes(source)`, December 2026): a scene's own glass may be built on the
library's bottle. The generator finds the library files it needs by looking
in that one file for names the library defines. This is a scan of the kind
rejected above, but a far smaller one: it reads a single file and follows
nothing, because library files still never call each other.

---

## 2 · The tree

```
glsl/library/shapes/
  _vocabulary.glsl        the definition of what is always compiled: its
                          #include list is what the tracer compiles and what
                          the generator reads to know what not to paste in
                          again, so the two cannot drift

  profiles.glsl   plane curves and filled shapes, always compiled

  primitives/     exact closed forms
                  always compiled:  box ball halfSpace cylinder cone torus
                  on demand:        triangle capsule ellipsoid boxFrame line
                                    doubleCone tetrahedron octahedron
                                    dodecahedron icosahedron

  ops/            always compiled; holds no shapes: the operators
                  smooth.glsl   opSmoothUnion / Intersect / Subtract, opSubtract, opOnion, opRound, opExtrusion
                  fold.glsl     opSym* opRep opRepLim opRadial* opElongate opTwist opRevolution opBend opTwistedExtrusion
                  inversion.glsl opInvert opInvertDistance
                  curve.glsl    opCurveTube
                  complex.glsl  cMul, cConj, cPow, cArg
                  poincare.glsl hyperbolic geometry in the unit ball
                  hyperbolicPlane.glsl disk, band, lines and reflection triangles
                  polyhedra.glsl shared reflection chamber and part selection

  models/         on demand    gem bottle bottleTorus cocktailGlass pint
                               filledBottle filledCocktailGlass filledPint
                               kleinBottle bunny mobiusBand polytope4D
                               torusKnot ribbonKnot cabledKnot hopfFiber
                               milnorBinding milnorPages
                               reflectionPolyhedron hypPolyhedron idealOctahedron
                               hypDod hypDodHoneycomb hypCoxCube
                               hypBall hypTube hypCapsule hypIdealTube
                               horoball hypHalfSpace
  fractals/       on demand    apollonian dynamics kleinian menger tangentPacking
                               descartes soddy soddyLimit
  tilings/        on demand    coxeter hyperbolicHoneycomb cubeGrid lattice planeTiling
  environments/   on demand    room cove
  vendor/         on demand    cables chain serpinski teapot vase (§5)
  varieties/      formulas, not shapes: see varieties.md
  variety.glsl    the distance estimate every variety uses
```

A folder says **what the mathematics is**: `primitives/` is exact closed
forms; `fractals/` includes escape-time estimates and tangent packings; `tilings/` is periodic or
endless structures; `models/` is named objects written by hand;
`environments/` is for a shape whose solid is the *outside*.

A shape's name is its own everywhere, so a scene writes `lib.torus` whatever
folder the file is in. Two shapes with one name are refused when the library
loads.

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
wall of thickness `2*t`, or pass `d` to `opExtrusion(d, p.z, halfDepth)`
for a solid with rounded rims.

## 3 · What a shape file holds

A shape file is plain GLSL. The generator learns what it offers from the
names of its functions; there is no other description to keep in step.

```glsl
// a shape. p is in the shape's own coordinates
float gemDistance(vec3 p, float size){ ... }

// optional: something cheaper that never overestimates the distance
float gemBound(vec3 p, float size){ ... }

// optional: an exact ray intersection, in world coordinates
float ballTrace(Ray ray, vec3 centre, float radius){ ... }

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
| `<name><Something>Data(vec3 q, ...)` | something a material may read, under the name `somethingData` ([shape-data.md](shape-data.md)) |
| `op<Verb>(...)` | an operator. In `ops/` only |
| `sd<Name>2D(...)` | a plane profile in `profiles.glsl` |
| `<name>_helper(...)` | private to its file |

- The parameters of `Bound`, `Trace` and `Data` must be among those of
  `Distance`. That is how the generator can call each with the object's own
  numbers.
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

**`cylinderSlab` is not the cylinder.** It returns `max(radial, axial)`,
which is exact inside and an underestimate outside the rim; `cylinderDistance`
is the exact rounded cylinder. Both are safe as bounds, but they give
different numbers, and the glassware's bounds are built on the slab.

---

## 4 · Adding a shape

Write one file:

```glsl
//----------------------------------------------------------------------------
// WIDGET: what it is, what the parameters mean, and any mathematics worth knowing.
//----------------------------------------------------------------------------

//helpers private to the file carry its name
float widget_lobe(vec3 q, float k){ ... }

// p is in the widget's own coordinates (origin at ...)
float widgetDistance(vec3 p, float size, float twist){
    return opSmoothUnion(widget_lobe(p, twist), cylinderDistance(p, size, 1.0, 0.05), 0.1);
}

//optional: a bound. its parameters are among Distance's
float widgetBound(vec3 p, float size){ return length(p) - 1.4*size; }
```

Put it in the folder that matches what it is. That is all:
`lib.widget({size, twist})` exists, a misspelled parameter is refused with the
real names, and any primitive or operator may be called with no declaration.

A shape for one scene is the same file in the scene's `src/` folder
([scene-authoring.md](scene-authoring.md) §4).

Give each shape a scene so it gets render-tested. The five vendor models
currently have no dedicated scenes.

---

## 5 · Worth knowing about particular files

**The vendor models** came from NVIDIA's sdf-explorer. Each file keeps its
original credits and licence. All five take a uniform `size` and can share a
scene. The spelling `lib.serpinski` follows the source collection.

- [`chain`](../glsl/library/shapes/vendor/chain.glsl) stretches a torus with
  `opElongate` to make one link. The links sit in two rings of ten, staggered
  by 18°. At each sample, round the angle to the nearest sector in each ring
  and test just those two links. Neighbours roll by 81° relative to one
  another. The scene named `chain` demonstrates chaining shape operations.
- [`cables`](../glsl/library/shapes/vendor/cables.glsl) draws fifty disks in a
  cross-section. At angle `a` around the y axis, evaluate that fixed profile
  at `rot2(3.0*a) * opRevolution(p, 3.0)`. The bundle twists three times per
  lap. A local warp and a small sphere produce the bulge.
- The Möbius band uses a strip. The [square trefoil](../scenes/trefoil/src/trefoil.glsl)
  uses two opposite squares that trade places after one lap.

**[Torus knots and cables](../glsl/library/shapes/models/torusKnot.glsl)** start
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
  of disk positions per lap about y. `opRadialZ` folds the ring onto one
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

**[`lib.hopfFiber`](../glsl/library/shapes/models/hopfFiber.glsl)** takes a unit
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

**[Milnor open books](../glsl/library/shapes/models/milnor.glsl)** use a single
complex polynomial for the binding, pages and their colours. Import
[`milnor`](../js/presets/milnor.js) from the presets.

```js
const book = milnor(2, 3);
const binding = book.binding({radius: 0.1});
const pages = book.pages({count: 3, phase: 0.5});
```

Use the binding as a solid and the pages as a two-sided `surface`.
The [trefoil example](../scenes/openBook/src/scene.js) draws three trimmed
pages. To see one complete page up to the gold binding, set Pages to 1,
First page to 0.5 and Page extent to 1. Drag First page to turn the book.
Page extent cuts off the part with larger |F|. A ball also cuts the view at
radius 3.25 because phase zero runs through the projection pole.

The [complex helpers](../glsl/library/shapes/ops/complex.glsl) take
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

**`bunny`** has both a bounding sphere of radius `0.85*size` and a guard
inside its distance function. The network is only valid inside the unit
ball in model coordinates. The guard handles direct calls to the distance
function outside that ball, even when the caller skips the bound.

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

- **Is the taxonomy right?** `environments/` holds two files. Folding it into
  `models/` is cheap, since a folder is not part of a name.
- **`polytopes`** beyond the regular 4-polytopes: needs a design.

## 7 · History that used to be in the code comments

Moved here in December 2026, when the comments in `glsl/library/shapes/` were cut down
to what the code does. By file:

- **`glsl/library/modifiers/carve.glsl`.** The carving field is fixed to the sphere lattice. An
  idea not built: let `carve()` take a distance field from the caller (`by:`),
  declared with a Lipschitz constant. Wait for a second carving field.
- **`variety.glsl`.** `varietyShell` once read `abs(dist + inner) - inner -
  outer`, which reached `2*inner + outer` inward, twice the stated inner
  thickness. It now matches what the generator's `shell()` emits.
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
- **`cylinder.glsl`.** The rounding adds to the height but not the radius. That
  is inherited and kept because the glassware is built on it. `cylinderSlab`
  and `cylinderDistance` stay separate because merging them would change every
  bound that uses the slab.
- **[Glass gasket](../scenes/apollonianGasket/src/gasket.glsl).** The old scene saved `foldOffset` 0.877,
  where 98% of the ball reads as solid, so the port rendered a smooth sphere.
  Two earlier diagnoses blamed the epsilon and then the estimate; the cause
  was the value. The final distance was also missing a division by `radius`.
  The bound was added in the port.
- **`fractals/kleinian.glsl`.** The correction for the sphere inversion used R
  where R² belongs. That is safe for R < 1, which all the presets use (0.8),
  but for R > 1 it overstepped by up to a factor R and left holes
  (kleinianSpiral's knob reaches 3). It is now `max(R, R²)`: the old value at
  R <= 1 and the true one above.
- **`fractals/menger.glsl`, `models/kleinBottle.glsl`.** The old files divided
  p by `size` and did not scale the distance back, so for size < 1 the march
  could overstep. Menger now works in object units throughout. The
  initial box doubles as its bound. Each subdivision cuts away the
  points with at least two coordinates in the middle third of a cell.
- **`models/kleinBottle.glsl`.** The side handle's term changes up to 1.545
  times as fast as distance (measured; the script it cited, `audit/distance/klein.mjs`,
  is no longer in the repository). With only
  the overall 0.8 the bottle was at 1.24 and a relaxed march could step through
  a thin wall. Scaling that one term by 0.8 as well brings it to 0.99.
- **`tilings/cubeGrid.glsl`.** The block was once centred on the origin, which
  cut the outermost bars in half lengthwise. It is now cut on cell walls,
  centred half a cell off the origin.
- **`tilings/hyperbolicHoneycomb.glsl`.** `hc_toEuclid` once converted only
  distances outside a surface and returned the raw hyperbolic depth inside.
  Near the boundary that is 1/z times too deep, and about 0.45% of paths per
  frame passed through thin tubes. Below z = 0 the function once returned
  +1e6, so a step that landed under the floor went through it.
- **`models/hypCoxCube.glsl`.** The saved parameter `n = dihedral`
  gives an exterior angle of 2π/n. The interior angle is π − 2π/n.
  The cube is ideal at n = 3 and compact for 3 < n < 4. For example,
  n = 3.6 gives a 72° interior angle, so five cubes meet around an edge.
  The legacy name and formula are preserved for existing scenes.
- **`models/hypDod.glsl`.** The old file normalized with 1.618 in place of phi,
  tilting each face by about 8e-6. The port uses exact phi.
  The same twelve mirrors define `lib.hypDodHoneycomb({tubeRadius, cutRadius})`.
  Reflect the point into the central dodecahedron and find the edge shared
  by its two nearest faces. At a vertex the third mirror is perpendicular
  to the edge, so reflection continues it straight into the next cell. The tubes
  keep a constant hyperbolic radius and appear thinner near the boundary.
  Set the Euclidean cutoff between 0.54 and 0.98 to see successive layers
  in the unit ball. See [honeycombMarble](../scenes/honeycombMarble/src/scene.js).
- **`models/polytope4D.glsl`.** The old file had two materials and a custom
  `setData`; now it is one region and `partData` says vertex or edge. The old
  fixed bound `length(p) - 2.4` clipped the figure at some spins: for the
  hypercube at vertexRad 0.15 the extent runs from 1.25 at spin -45 to 3.76 at
  spin 0. The spin was a mat3 and is now an axis and an angle.
- **`scenes/trefoil/src/trefoil.glsl`.** The knot now lives beside its demo.
  It reached `0.677*size` in 4M samples, so its bound shrank from `1.9*size`
  to `0.80*size`. A rotation matrix became the equivalent axis swizzle.
- **`models/bunny.glsl`.** The guard's distance is scaled by `size`; without
  that it overstepped for size < 1.
- **`varieties/`.** `barthDecic`: the earlier hand-written version squared the
  (2 - φ) coefficient in the last factor and rendered wrongly; the published
  form does not. `sarti`: the dodecic was once its own file, `sarti12.glsl`.
  `escudero`: the reference's `Escudero9_2` is a hand-written affine patch and
  is skipped, since the generator derives the patch. `togliatti`: the
  reference's third variant differs by an overall factor and is skipped.
