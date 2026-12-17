# Geometry audit

**Keep one way to compose a shape.** A ball, a lifted drawing, an equation
and a scene-local GLSL field already support the same operations. Most of
the complexity worth removing was in the steps between an author's formula
and the distance the marcher actually uses.

## What a scene author needs to know

| Start with | Use | Result |
| --- | --- | --- |
| A library field | `lib.ball({radius: 1})` | A 3D shape |
| A drawing | `profile.circle({radius: 0.2}).revolve(1)` | A 3D shape |
| An implicit equation | `variety('x^2 + y^2 + z^2 - 1')` or a named formula in `varieties` | A 3D shape with an estimated distance |
| A handwritten distance | `shapes(source)` | Constructors with the same argument rules as `lib` |
| A handwritten equation | `formulas(source)` | Constructors with the same argument rules as `varieties` |

Place the result with `solid` for a volume or `surface` for a two-sided
sheet. A clip gives a solid a new face. The same clip leaves the rim of
a sheet open. A group places objects together and keeps their identities.

Two special cases earn their place. A filled vessel measures several
regions at once so both sides agree about the same wall. A lamp or backdrop
from `trace` computes an intersection along a ray. Neither has one signed
field that could sensibly take all the methods on `Shape`.

For new work, try the [lens example](shape-library.md#4--adding-a-shape).
The file containing its mathematics is also its parameter list.

## How much of this is used?

The [catalogue](../js/scenegen/catalogue.js) contains **58 subject
constructors**, including 34 with bounds and four with multiple regions.
There are seven traced constructors, six profile primitives and 48
library equations. The equation suite also checks one standalone formula.

I inspected the prepared GLSL of 389 gallery entries before this pass.
The shared library is separate from these strings. Counts below measure
the number of entries containing a particular construction, including
shared families. They overlap. They do not count rays or minutes of GPU time.

| Feature in the prepared scene | Entries | Consequence for the API |
| --- | ---: | --- |
| A generated object bound | 208 | Bounds are part of normal use. Keep them automatic. |
| A local GLSL definition ending in `Distance` | 144 | Adding a shape beside a scene deserves the same care as adding one to the library. |
| A generated `toLocal_` function | 127 | Keep object placement distinct from deformation inside a shape. |
| A call to `varietyDistance` | 63 | Keep automatic differentiation behind the equation interface. |
| A clipped sheet | 54 | Reuse the signed field for the gap and the normal. |
| A call to a 2D profile function | 41 | Keep the drawing vocabulary small and share the Boolean operations. |
| A multi-region object | 41 | One calculation can supply several materials. |
| A call to carve, engrave, split, flute, hammer or weather | 21 | Keep their mathematics in the individual GLSL files. |

Counts come from the same prepared scene chunks that
[`audit-scenes.mjs`](../scripts/audit-scenes.mjs) measures. A constructor
with no direct calls may still have a useful GLSL function. For example,
the empty and filled cocktail glasses share their wall calculation.

## Confirmed failures and repairs

### The nearest copy

The [twelve trefoils](../scenes/materialPortrait/src/scene.js) used a grid
with spacing 1.72. At `(0.86, 0.335, -0.859)` the point is just inside the
central row. Its trefoil gives a step of about 0.134. The next row has
a tip at z = −1.72 + 0.48 + 0.2 + 0.135 = −0.905, only **0.046** away.
A ray toward −z with a stop at 0.1 missed the tip in WebGL.

The grid fold chooses the nearest *center*. For an asymmetric subject
that can select the wrong surface even if each copy fits inside its
cell. The overlap check for relaxed marching assumes that the original
step was safe. It cannot recover a hit after an early exit at the stop.

The scene now places twelve objects with a shared shape and a different
finish at each center. The regression ray hits the right tip. The shorter
scene costs more generated code, 538 lines versus 282, and twelve cheap
bounds per step. The other scenes keep the inexpensive one-copy fold.
Use it for a grid of centered spheres or wedges that agree at their seams.
See [repetition and seams](scene-authoring.md#things-worth-knowing-about-particular-methods).

### A bound can hide glass

Two synthetic examples put a broad neck on a narrow vessel. At the
outer wall, the shape's field was zero but the march proposed 0.35
for the [bottle](../glsl/library/shapes/sdf/objects/bottle.glsl) and
0.45 for the [ring decanter](../glsl/library/shapes/sdf/objects/bottleTorus.glsl).
The old bounds ignored the neck radii. The new ones include both ends
of the neck, wall thickness and the full smooth-union allowance.

For a smooth minimum the correction is `k*h*(1-h)` with h in [0,1].
Its maximum is k/4. The bottle starts from actual cylinder distances,
so padding the enclosing volume by this amount is enough. Applying
that argument to an arbitrary rescaled field would be unsafe.

The filled bottle and pint now compute their shared body or cavity once.
For example, `body + thickness` is zero exactly on the bottle's inner
wall. Intersecting that region with the half-space below the fill line
gives the drink. No second evaluation or separately modelled lining is needed.

### The generator changed the meaning of an expression

A radius written as `0.1 + 0.2` became `d - 0.1 + 0.2`. On a unit sphere,
the intended zero at radius 1.3 returned **0.4**. The same precedence error
affected explicit growth bounds and asymmetric shells. The generator now
groups the operand. A shell has two straightforward inequalities.

```glsl
// Keep -inward <= d <= outward.
return max(d - outward, -d - inward);
```

A symmetric shell uses `abs(d) - t`. Profiles now accept either form too.

### Wall width depended on the march step

On an equation, applying that interval to the shortened march step made
walls too thick. Even the plane `variety('x').shell(0.05)` put its faces
farther than 0.05 from the origin. The new [variety shell](varieties.md#wall-thickness)
uses the equation and its gradient to place both faces before damping.
The twelve scenes that shelled equations have new widths. Old saved
widths may need adjusting because the old error varied with the equation
and the point on it.

### Small authoring failures

- Hit data now belongs to the longest matching shape name in the file.
  A parameter of `orbRingWidthData` used to be checked against `orbDistance`.
  The library has a real pair of overlapping names, `soddy` and `soddyLimit`.
- A capsule whose endpoints meet becomes a ball. The old formula divided
  by the squared length of a zero segment.
- A literal that rounds to a whole float keeps its float type. Positive
  march tolerances must survive conversion to float32, and the step budget
  must fit a positive GLSL integer.
- A blend width must stay nonnegative. A negative k reverses the selection
  made by smooth minimum, invalidating the containment rules for a cut.
  Grid spacing must be positive and grid limits count whole cells.
  Authors supplying raw GLSL expressions remain responsible for their ranges.

## Mathematics worth reading

- [Box frame](../glsl/library/shapes/sdf/primitives/boxFrame.glsl).
  A strut spans the box along one axis and hugs the faces along the other two.
  A single box formula serves all three directions.
- [Cone](../glsl/library/shapes/sdf/primitives/cone.glsl).
  A meridian section reduces the problem to the nearer cap and a sloping
  segment. Equal radii recover the cylinder.
- [Gem](../glsl/library/shapes/sdf/objects/gem.glsl).
  Fold the horizontal plane into 45 degrees. In that sector only the
  normals at 0, 22.5 and 45 degrees matter. There is no polar angle to
  evaluate on the axis.
- [Radial repetition](../glsl/library/shapes/ops/fold.glsl).
  A single planar wedge fold handles all three axes, regular polygons
  and the transverse disks of the torus knots.
- [Clipped sheets](../js/scenegen/emit.js).
  The generator previously expanded the entire field twice in 75 places.
  All reuse the signed function now. In 50 the clip is also the bound.
  The other 25 retain a distinct clip, since a loose enclosure cannot
  define the actual rim.

## Where accuracy is deliberately limited

**Transforms.** Translation, rotation and reflection preserve lengths.
For a stretch by positive factors, multiplying by the smallest factor
is safe in every direction. It can give short steps on a long axis.
Inversion contracts a finite step with `d*r*r/(1 + r*abs(d))`.
The pole still corresponds to infinity. Features near it eventually
fall below the hit tolerance.

**Modifiers.** An inward cut can retain its original enclosure.
Displacement also needs a height range and a slope bound. The former
encloses peaks and the latter shortens the step. Keep these independent.
A custom `.modify()` is a mathematical promise by the author. Parsing
GLSL to prove it would be disproportionate.

**Equations and fractals.** A correct gradient does not prove the
distance estimate safe. Critical points, fast changes of curvature and
finite inversion orbits still need care. The equation tests compare
values and derivatives. A smoke render only catches failures to draw.

## Where a formula belongs

Ask what the caller learns. If a function answers a geometric question
that several shapes ask, put it in [math](../glsl/library/math). A shape
decides which part to draw, how thick it is and how far a ray can step.
When several views make the same artistic choices, share their construction
in [scenes/shared](../scenes/shared). Leave the distinguishing parameters
in each scene.

**Hyperbolic geometry.** [Point conversions and isometries](../glsl/library/math/poincare.glsl)
work independently of any tiling. The [Coxeter calculations](../glsl/library/math/coxeter.glsl)
fold a point, recover the inverse isometry and measure the chamber sides.
The [honeycomb](../glsl/library/shapes/sdf/tilings/honeycomb.glsl) chooses
rib widths and the visible cut. [Twin Cities](../scenes/shared/tilings/cities.glsl)
uses the same mirrors to build walls on the polar planes.

**Tangent packings.** [Descartes replacement](../glsl/library/math/descartes.glsl)
ranks circles or spheres by power and replaces one. A painted plate can
ask for the nearest disk visited. A [relief](../scenes/packingRelief/src/relief.glsl)
must evaluate each candidate because a taller neighbor can be closer.
[Soddy Foam](../glsl/library/shapes/sdf/fractals/soddy.glsl) chooses
which spheres to hide above its cut. The [spherical packings](../scenes/shared/packings/spherical.glsl)
use a different representation for caps on the unit sphere.

**Inversion fractals.** The [orbit](../glsl/library/math/apollonian.glsl) tracks
the folded point, magnification and minima. The [gasket studies](../scenes/shared/packings/gasket.glsl)
choose the shift, field level, clip and step factor. A circle's bend and
generation are meaningful in the Descartes construction only.

**Surface charts.** [Costa](../glsl/library/shapes/sdf/topology/costa.glsl)
uses a seed grid and a square domain. [Enneper’s star](../scenes/enneperStar/src/star.glsl)
starts from xy and stays in a disk. Both use
[`conformalStep(delta,du,dv)`](../glsl/library/math/surfaces.glsl).
It requires perpendicular tangents of equal length. A general parametric
surface would need to solve a two-by-two system. The regular central field
of [ordinary Enneper](../glsl/library/shapes/sdf/topology/enneper.glsl)
comes from its own cubic, so it stays beside its distance estimate.

## Mathematical checks

The [WebGL probes](../render-tests/scenegen/mathematics.js) evaluate the
same functions as the scenes. Compare the output with a second construction
of the geometry whenever possible.

- **[Hyperbolic geometry](reflections-and-poincare.md#poincaré-geometry).**
  A translation near the rim sent a fixed ideal endpoint to infinity.
  The half-space bend had the same cancellation near its pole. At height
  0.0001 it returned 100 million in place of 10,000. Both maps now use
  the same quotient with a sum of squares in the denominator. Test distance
  preservation, the ideal geodesic against two orthogonal mirrors, the
  {7,3} triangle angles, and folding a {5,3,4} chamber and unfolding it again.
  The band round trip recovered 0.320084 for 0.32 on SwiftShader. Its
  tolerance is 0.0001 in hyperbolic units.
- **[Packings](apollonian-packings.md).** The two chains tangent to the
  right disk and the enclosure of [−1,2,2,3] have bend n²+2 and bend times
  center (n²−1,2n). The test reads the actual material for −24 ≤ n ≤ 24.
  The strip test checks centers on either side of the origin. The mosaic
  test checks heights and materials at zero and one replacement. On Metal,
  a loop with a variable cap count opened the first icosahedral gap at
  depth zero. An explicit stop before the fourth cap gives the expected
  rim distances on both Metal and SwiftShader.
  In Soddy Foam a search with no surviving candidate gave a step of 4.2
  across a unit ball. Test a ray through one of the two remaining spheres
  at cut −0.6. A second test checks four centers at cut zero, where roundoff
  could remove spheres on the plane itself.
- **[Inversion fractals](apollonian-packings.md#inversion-fractals).**
  The orbit through (½,½,½) at r² = 1.125 has period two and unit net
  magnification. On Metal a literal starting point produced an incorrect
  magnification of 57.665. The test uses a per-pixel input as the scenes
  do. Both renderers recovered 1 with that input.
- **[Minimal surfaces](minimal-surfaces.md).** Enneper’s polynomial
  produced an estimated gap below 0.00000003 at a point 0.005 above the
  saddle in the marble. Both views now use the regular central field.
  Check 81 parametrized points, orientation across the double curves and
  the signed gap through the actual marble. Other probes check the Costa
  tangent frame and chart recovery, plus mean and Gaussian curvature on
  the catenoid, helicoid and both Scherk surfaces.

The next useful comparisons are rays through **deep packing gaps**,
**honeycomb widths close to the ideal boundary** and **sheet changes
near the Costa handle**. The packing and surface estimates can still
skip fine features. For periodic Fourier fields, measure period and
connectivity before interpreting curvature as a property of an exact
minimal surface.

## Verification and migration

The initial geometry pass drew all 389 scenes at 80 × 60 with two samples
per pixel on Metal. After extracting the shared calculations, 123 geometry
cases passed on both Metal and SwiftShader. The equation suite checked
9,800 points and the independent Costa calculation checked 11,256.
The gallery build and scene inventory passed.

Of 41 comparisons at 112 × 88 with six samples per pixel, 36 matched
exactly and Costa fell within the rounding threshold. Repeated renders of
Chamber, Dual Honeycombs, Hexagonal Pavilion and Costa Detail differed
on Metal. The geometry probes check their calculations independently.
Another 38 scenes passed a smoke render. These checks do not establish
visual equivalence at full resolution.

The packing pass brought the geometry suite to 127 cases on both
renderers. Of 30 comparisons at the same size, 19 matched exactly
and seven fell within the rounding threshold. Coxeter 6 differed at
2.5% of pixels. The projected mosaic, Coxeter 4 and Gasket Limit varied
between Metal runs. In the mosaic the differences follow the tile
bevels. Gasket Limit now measures depth in each pulled-back sphere,
as described in [Cubic inversion groups](coxeter-gaskets.md).

During the initial geometry pass, 87 prepared scene
chunks changed and the controls, targets, skies and march settings
were identical. Shared GLSL changes also reach scenes whose generated
chunks stayed identical. The longest generated line was 109 characters.

With the wall tests, all 130 geometry cases passed on Metal and SwiftShader.
The tests measure both faces, including after a live scale change. All
twelve control renders matched exactly at 24 samples per pixel. The twelve
retuned scenes varied between Metal runs, so I also checked the openings
and silhouettes in lit previews.

Run `npm test`, `node scripts/audit-scenes.mjs` and
`node scripts/render-diff.mjs --geometry`. The last command runs
[point and ray tests](../render-tests/scenegen/geometry.js). Add
`--software` for SwiftShader. Use `--smoke --size 80x60 --frames 2`
instead of `--geometry` to draw the gallery.

The `honeycomb(symbol, options)` builder still provides `skeleton`, `repeat`
and `floor`. Direct callers of the low-level `lib.coxeter` constructor
should use `lib.honeycomb` with the same arguments. In handwritten GLSL
use `hypLift` and `hypProject` to change models, `coxeterMirrors` and
`coxeterFold` for reflections, and `HONEYCOMB_VERTEX` to select vertex materials.

The high-level `apollonianPacking` options are unchanged. Direct callers
of `lib.descartes` now supply a boolean for `pearls`. The custom geometry
callback receives `seed` as four column vectors that can be passed
directly to a `mat4` input. For handwritten loops, see the
[planar walk](apollonian-packings.md#drawing-each-circle).
In Soddy materials replace `.x`, `.y` and `.z` on `ballData` or
`cavityData` with `.gap`, `.radius` and `.slot`. The slot is an integer.

GLSL that directly calls `bottleBound` or `filledBottleBound` now passes
`neckRadius` after `baseHeight`. `bottleTorusBound` takes the same inputs
as its distance function and `filledPintBound` also takes `level`. The
old internal bottle helpers became `bottle_body` and `bottle_wall`. For a
cavity use `bottle_body(...) + thickness`. Use `pint_cavity` in place of
`pint_inner`. Regenerate standalone exports that refer to the old
helpers or the former `march_<name>` functions.
