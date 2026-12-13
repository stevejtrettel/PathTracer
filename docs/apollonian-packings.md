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
coordinates. The shader also receives the original bend scale for colouring and relief.

The strip root [0,0,1,1] gives parallel lines at y = ±1. By default
the shader shows four periods between x = −4 and x = 4. A 4:1 camera aimed down
the z axis fits the strip at distance 3 with a horizontal FOV of 112°.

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
material: choose(
    [glsl`packingData.gap > 0.0`, ink],
    [glsl`round(packingData.curvature) == 5.0`, gold],
    enamel)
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
`seed`, `steps` and `bendScale`. Use the relief loop as a starting point.
It evaluates a profile for each candidate along the search path because
a nearby tall column can be closer than the circle under the query.
Keep each profile within its disk footprint. Very tall, narrow features
may need a smaller march step.

## One replacement

The [shader](../glsl/shapes/fractals/tangentPacking.glsl) stores a sphere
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
roundoff. The nearest gap along this path is a distance estimate for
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
  `ballData.y` gives the radius used to choose the glaze.
- [Soddy Limit](../scenes/soddyLimit/src/scene.js) removes the interiors
  of the balls from the unit ball, then keeps z ≤ cut. Gold marks the
  exposed section and blue porcelain lines the cavities. The section passes through
  spheres even when their centres are above the plane.

The residual set is what survives after infinitely many removals,
including the sphere boundaries. At finite depth the gold still has
area. Raise the replacement count to watch smaller holes appear.

## Inversion fractals

[Apollonian](../scenes/apollonian/src/scene.js) and
[Apollonian Gold](../scenes/apollonianGold/src/scene.js) colour the
same orbit trap in different ways. [The glass gasket](../scenes/apollonianGasket/src/gasket.glsl)
uses the same [cube fold and sphere inversion](../glsl/shapes/fractals/apollonian.glsl)
with a shifted fold and a unit-ball clip. These distance estimators
work on a point's orbit. Use the Descartes constructor when you need
individual circle centres, radii or bends.

One step of the orbit wraps a point into the cube $[-1,1]^3$ and
inverts it in a sphere. With no shift the two maps are

$$
q = p - 2\operatorname{round}(p/2), \qquad
p' = \frac{r^2}{|q|^2} q.
$$

Wrapping translates each cell, so it preserves lengths inside the cell.
The derivative of inversion reflects across the plane perpendicular to
$q$ and scales by $r^2/|q|^2$. That is why [opInvert](../glsl/shapes/ops/inversion.glsl)
multiplies the point and the running magnification by the same number.

After ten steps we measure the L1 distance to the nearest coordinate
axis. For the z-axis this is $|x|+|y|$. Divide the smallest of the three
distances by the accumulated magnification, including the initial inversion.
This gives a local estimate. The quarter step is a marching precaution.
