# Apollonian packings

In [Descartes](../scenes/descartes/src/scene.js), turn **Replacements**
down to zero. Three circles touch each other and the unit circle. At one
replacement each of the four gaps receives a new circle. Toggle **Three
equal circles** for the symmetric seed and **Lift to spheres** to put a
sphere at each centre with the corresponding radius.

## From four signed bends

[The Descartes scene](../scenes/descartes/src/scene.js) takes the four
curvatures in `bends`. A bend is 1/r for a circle, −1/R for the outer
circle and 0 for a line. The four bends must satisfy
(sum of bends)² = 2 × (sum of squared bends), with positive total bend.

```js
import {apollonianPacking} from '../../../js/presets/index.js';

const disk = apollonianPacking([-1,2,2,3]);
const pearls = apollonianPacking([-3,5,8,8], {pearls: true, steps: 12});
```

Use the shape in a solid. Both versions expose `packingData`. For the
symmetric packing, use the same constructor with three equal inner bends.

```js
const k = 1 + 2/Math.sqrt(3);
const symmetric = apollonianPacking([-1,k,k,k], {depth: 0.018});
const strip = apollonianPacking([0,0,1,1], {extent: 4});
```

`depth` is the half-thickness of a flat plate. `extent` is the half-length
of a strip of disks or spheres. Both accept positive numbers or float knobs.

[JavaScript](../js/presets/packings.js) reduces the quadruple to its root
by reflecting the largest bend whenever that makes it smaller. For
example [15,2,2,3] and [−1,2,2,3] give the same packing. **Replacements**
counts from that root. Input order and common positive scale do not
affect the framing. The enclosing circle is normalized to radius 1.
To restore the original scale for [−3,5,8,8], call `.scale(1/3)`.

For the normalized root [−1,b,c,d], place the first inner circle on
the positive x axis. Write x = b−1. For a circle of bend k the vector
k times its centre has length k−1. Tangency to the first circle fixes
its horizontal component at k−1−2/x. The Descartes relation gives
the vertical components for c and d as y = (b+c−1−d)/x and y−2.
The exported `descartesSeed(bends)` returns the four vectors in shader
coordinates. Pass them directly as the four columns of a GLSL `mat4`.
The shader also receives the original bend scale for colouring and relief.

The strip root [0,0,1,1] gives parallel lines at y = ±1. By default
the shader shows four periods between x = −4 and x = 4. A 4:1 camera aimed down
the z axis fits the strip at distance 3 with a horizontal FOV of 112°.

## Pappus chain

Run `npm run dev pappusChain` for the full portrait or `npm run dev pappusDetail` for the close-up.
Both lift the planar packing (−3, 4, 12, 13) to spheres with coplanar centers.
The sapphire has center (1/4, 0) and radius 3/4. The inner edge of the gold rim is the unit circle.

Number the largest gold sphere 0. Moving in either direction, the bend of member n
is b = 12 + n². Its radius is 3/b, and its center is (1 − 21/b, 6n/b).
Thus its signed height above the horizontal diameter is exactly n times its diameter.
Both sequences approach the tangency at (1, 0).

The [shader](../scenes/shared/packings/pappus.glsl) selects the chain by b(1 − x) = 21.
For this linear quantity the enclosing circle contributes −3, the sapphire contributes
3 and the two chain members contribute 21 each. Thus the next member again gives 21.
Switch off **Porcelain in the gaps** to see the two sequences alone.

### Inside the gaps

The [diagonal study](../scenes/pappusLace/src/scene.js) and [detail of a single gap](../scenes/pappusGap/src/scene.js)
use the same seed and lift, with a thinner enclosing wire and 34 replacements by default.
Toggle **Fill the gaps** to isolate the principal chain. With the fill on, the first
sphere between two successive gold spheres and the enclosing circle is ivory.
It has b(1 − x) = 2(−3 + 21 + 21) − 3 = 75. The analogous sphere against the
sapphire gives 2(3 + 21 + 21) + 3 = 93. The smaller spheres use turquoise
and gold bands of this same quantity, so corresponding gaps repeat the colors
as the chain shrinks.

## Drawing each circle

[Packing Relief](../scenes/packingRelief/src/scene.js) draws a short
cylinder for each disk. Toggle **Gold rings** to replace the cylinders
with round wire. Height and colour are defined in the example.

In a material, use `packingData` to get a `PackingCircle` at the local
point projected onto the packing plane.

| Field | Meaning |
| --- | --- |
| `curvature` | Positive bend in the units of the input quadruple |
| `centre` | Local xy centre, including the correct copy in a strip |
| `radius` | Radius after fitting the packing to its frame |
| `gap` | Distance to the circumference, negative inside |
| `slot` | Index of the circle in the four-circle configuration |
| `generation` | Replacement that introduced it, starting at zero for seed circles |

For instance, the largest inner circle of [−3,5,8,8] has radius 3/5
and curvature 5. Multiplying the bends by two preserves the picture's
geometry but changes that curvature to 10. In a gap the data describes
the closest circle visited. Use `packingData.gap > 0.0` to colour the
background separately.

```js
material: enamel
    .where(glsl`round(packingData.curvature) == 5.0`, gold)
    .where(glsl`packingData.gap > 0.0`, ink)
```

To change the relief, edit `columnHeight` in
[relief.glsl](../scenes/packingRelief/src/relief.glsl). The default
height is proportional to 1/√curvature. The prime rule raises prime
columns with a cap on the extra height of small circles. The third rule
uses 1/(generation + 1). Primality assumes integral input. Round away
float error before testing a bend. At high depth small circles and
integer distinctions can fall below shader precision.

For a different object, pass `geometry: args => myShape({...args, ...})`
to `apollonianPacking` in place of `pearls`. The constructor receives
`seed`, `steps` and `bendScale`. A nearby tall column can be closer than
the circle under the query, so the relief evaluates every candidate on
the search path.

```glsl
DescartesWalk walk = descartesStart(vec3(p.xy,0), seed, steps, bendScale);
PackingCircle circle;
float best = 10.0;
while(descartesNext(walk, circle)){
    best = min(best, reliefProfile(p, circle, showRings, rule, rise));
}
```

Pass `p` with its original z coordinate to measure the gap to a lifted
sphere. If you only need the closest candidate, call
`descartesNearest(p, seed, steps, bendScale)` directly.

Keep each profile within its disk footprint. Very tall, narrow features
may need a smaller march step.

## Cut stone on a brass tray

Run `npm run dev apollonianEnamel` for the packing with bends
`[-6, 11, 14, 15]`. Turn **Replacements** down to zero. The three
starting disks have bends 11, 14 and 15. **GCD with 6** assigns them
malachite, jasper and travertine. Increase the depth to see where
brass appears.

| Material | GCD of bend and 6 | Bend modulo 5 | Prime brass |
| --- | --- | --- | --- |
| Malachite | 1 | 0 | Composite |
| Jasper | 2 | 1 | |
| Travertine | 3 | 2 | |
| Brass | 6 | 3 | Prime |
| Lapis | | 4 | |

The [tray shader](../scenes/shared/inlay/tray.glsl) computes
the material from the original integer bend before cutting each piece.
The enclosing circle has radius 1 in the scene, so the uncut radius is
6 divided by the bend. **Gap** takes half the requested spacing off
each radius, capped at 19% to preserve small disks. Pieces smaller
than 0.003 in radius after cutting are omitted. Each piece has a brass
base. Switch **Table** between slate and walnut.

### Relief and the limit set

Run `npm run dev apollonianRidge` for a low view into the gaps. At uncut
radius r the top of a piece stands at

    h(r) = stock + lift / (1 + (r/0.065)²)

above its base. **Tile thickness** sets stock. **Small tile lift** sets
the maximum extra height. Set it to zero to make all the tops flush.
At the default lift of 0.035, a packing 200 mm across would have a
limiting rise of 3.5 mm. As the disks shrink, their tops accumulate
above the residual set. Finite depth and the minimum cut radius leave
individual columns visible.

### Two puzzles

Run `npm run dev apollonianPuzzle`. The left tray uses the original
quadruple with raspberry, cornflower, apricot and brass for GCDs
1, 2, 3 and 6. **Left generations** starts at ten. On the right the rim
and three seed disks represent `[-2, 3, 6, 7]`. The 4 + 12 + 36 pieces
from its first three generations lie on the table. Under **GCD with 6**,
the second palette uses amber, rose, sodalite and brass for 1, 2, 3
and 6 respectively. Both puzzles share the same bend rule.

[pieces.js](../scenes/apollonianPuzzle/src/pieces.js) starts from
`descartesSeed`, skips immediate reversals and places the loose pieces
largest first. Each keeps its centre in the finished tray as well as its
new position. [scene.js](../scenes/apollonianPuzzle/src/scene.js) writes
those positions into two constant arrays for [loose.glsl](../scenes/apollonianPuzzle/src/loose.glsl).
The shader treats all loose pieces as one SDF. At a hit it translates
the grain back to the original disk’s coordinates. Both trays and the
loose pieces use the same [stone and brass materials](../scenes/shared/inlay/inlay.js).

## One replacement

The [Descartes calculation](../glsl/library/math/descartes.glsl) stores a sphere
with centre c and radius r as `vec4(c/r,1/r)`. The last coordinate is
its bend. The enclosing sphere has negative bend. If the circumradius
of the seed centres is k times the small radius, tangency with the unit
enclosure gives (k + 1)r = 1. An equilateral triangle gives k = 2/√3,
and a regular tetrahedron gives k = √(3/2).

Hold all but one sphere fixed. The two solutions tangent to the fixed
spheres are related by the Descartes replacement rule. In these coordinates
it works component by component.

```glsl
vec4 next = 2.0 * others - old;  // three fixed circles in the plane
vec4 next =       others - old;  // four fixed spheres in space
```

Here `others` is the sum of the fixed vectors. At a query point p, rank
the balls by normalized power (|p − c|² − r²)/(2r). Replace the largest
while the replacement decreases its power. This follows a single path
into the gap containing p. **Replacements** caps the length of that path
from 0 to 60. The defining balls use the exact tangency rule up to float
roundoff. In three dimensions we also test the ball reached by reversing the last
two replacements at each step. The power ranking can switch just outside
a ball. Missing the adjacent candidate can send a ray through its front
face. The extra candidate uses the same depth and centre cut. This local
search still gives a distance estimate for
ray marching. Very small contacts can disappear at the pixel scale or
the march tolerance.

## Two views of the same tetrahedral packing

```js
lib.soddy({steps: 5, cut: 0.4, tilt: 12})
lib.soddyLimit({steps: 9, cut: 0.19})
```

- [Soddy Foam](../scenes/soddyFoam/src/scene.js) displays entire balls
  whose centres lie on or below the plane. Tilt rotates its normal about
  y in degrees. At 0° this gives the original centre.z ≤ cut test.
  With cut at 0.30, +12° hides the upper-right teal ball and −12° hides
  the lower-left one. Raise the cutoff to 1 for the full packing.
  `ballData.radius` gives the radius used to choose the glaze. Centres
  within 0.000001 of the plane count as on it to absorb roundoff.

  Try two replacements, tilt 0° and cut −0.6. All four seeds disappear
  but a pair of tangent spheres remains. Their radius is r = 1/(1+3√(3/2))
  and their centres are (1,1,−5)r/√2 and (−1,−1,−5)r/√2. A local search
  from the origin can miss both. The foam caps an exterior step at 0.05
  in the unit ball so the marcher samples new gaps as it travels. This
  empirical cap can cost extra steps and gives no guarantee at every depth.

- [Soddy Limit](../scenes/soddyLimit/src/scene.js) removes the interiors
  of the balls from the unit ball, then keeps z ≤ cut. Gold marks the
  exposed section and blue porcelain lines the cavities. The section passes through
  spheres even when their centres are above the plane.

Both shapes return a [`SoddyBall`](../glsl/library/shapes/sdf/fractals/soddy.glsl).
Use `ballData` on the foam and `cavityData` on the section. The fields
are `gap` (negative inside the ball), `radius` and `slot` (0 through 4).
The section measures the gap to the original ball before taking the
complement.

The residual set is what survives after infinitely many removals,
including the sphere boundaries. At finite depth the gold still has
area. Raise the replacement count to watch smaller holes appear.

## Inversion fractals

[Apollonian](../scenes/apollonian/src/scene.js) and
[Apollonian Gold](../scenes/apollonianGold/src/scene.js) colour the
same orbit trap in different ways. [The glass gasket](../scenes/shared/packings/gasket.glsl)
uses the same [cube fold and sphere inversion](../glsl/library/math/apollonian.glsl)
with a shifted fold and a unit-ball clip. These distance estimators
work on a point's orbit. Use the Descartes constructor when you need
individual circle centres, radii or bends.

The [shared study](../scenes/shared/packings/gasket.js) takes the squared
inversion radius from each scene. At zero shift the mirror sphere meets a
cube face at angle π/n when r² = 1/cos²(π/n). This gives [6−2√5](../scenes/gasketFive/src/scene.js)
and [4/3](../scenes/gasketSix/src/scene.js) for n = 5 and 6. Compare
[the open view](../scenes/gasketSphere/src/scene.js) and [the spherical cut](../scenes/gasketPortrait/src/scene.js)
at the same r² = 1.5.

One step of the orbit wraps a point into the cube $[-1,1]^3$ and
inverts it in a sphere. With no shift the two maps are

$$
q = p - 2\operatorname{round}(p/2), \qquad
p' = \frac{r^2}{|q|^2} q.
$$

Wrapping translates each cell, so it preserves lengths inside the cell.
The derivative of inversion reflects across the plane perpendicular to
$q$ and scales by $r^2/|q|^2$. That is why [opInvert](../glsl/library/shapes/ops/inversion.glsl)
multiplies the point and the running magnification by the same number.

After ten steps we measure the L1 distance to the nearest coordinate
axis. For the z-axis this is $|x|+|y|$. Divide the smallest of the three
distances by the accumulated magnification, including the initial inversion.
This gives a local estimate. The quarter step is a marching precaution.

## One tetrahedral packing, two views

[Shell](../scenes/apollonianShell/src/scene.js) and
[Plane](../scenes/apollonianPlane/src/scene.js) begin with the same
[four caps](../scenes/shared/packings/descartes.js). For each tetrahedral
vertex v, remove v·u > 1 from the unit sphere. The entries of v are ±1
with an even number of minus signs. At zero replacements all four caps
are present.

For a cap v·u > h, put k² = |v|² − h². On the forward hemisphere we
can test |v × u| < k. This avoids subtracting nearly equal numbers for
small caps. Seen in a plane through the axis, the rim sits at axial
height h/|v| and radial distance k/|v|. Inside the cap, the distance to
this rim gives the distance to the remaining shell. The
[shader](../scenes/shared/packings/spherical.glsl) keeps k = √2 for the
tetrahedron so the replacement coefficients remain integers as long
as they fit in a float.

The [stereographic projection](../scenes/apollonianPlane/src/projection.js)
chooses a pole in a nested sequence of gaps. This puts infinity outside
every seed disk. All four bends are positive, so the same planar walk
visits all four disks before doing any replacements. The [mosaic](../scenes/apollonianPlane/src/plane.glsl)
uses the disk radius to set the height, the signed gap to bevel the
edge and the slot to choose a colour. The material reads these values
together from `diskData`.

## Icosahedral circle packing on the sphere

[Fivefold view](../scenes/icosahedralPacking/src/settings.js) · [Detail](../scenes/icosahedralPackingDetail/src/settings.js) · [Distance calculation](../scenes/shared/packings/spherical.glsl)

For φ = (1+√5)/2 use the cyclic permutations of (0, ±1, ±φ) as
vertices v. On the unit sphere take the caps v·u > φ. Neighbours meet
in the direction of the midpoint of their edge. Each of the twenty
triangular gaps receives its own Apollonian packing. This differs from
a single tetrahedral Descartes configuration.

Write a cap as (v,h) with |v|²−h² = 1. External tangency gives
v·v′−hh′ = −1. The first cap in each gap has its axis along the face
normal and h = 3φ + 2√(3φ²−1). Subsequent steps use Descartes
replacement on all four coefficients. The shader folds a query into
one of the triangles and follows only the branch needed there.

Set Replacements to zero for the twelve seed caps or one for the
twenty additional caps. Tube radius thickens the residual set in
ambient space. The finite rendering stops at the selected depth or
when the next circle is smaller than the tube radius.
