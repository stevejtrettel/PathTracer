# Varieties

A shape given by an equation: the surface where a polynomial (or any smooth
formula) equals a chosen level, zero by default. How to use one in a scene is in
[scene-authoring.md](scene-authoring.md) §10. This file says what is worked
out from the equation, how a formula is written, and what was decided along
the way.

The designs this grew from are in [history/variety-builder.md](history/variety-builder.md)
and [history/equation-transpiler.md](history/equation-transpiler.md).

---

## 1 · From an equation to a shape

Only the equation is written. Four things are worked out from it:

1. **The gradient.** The generator writes GLSL that computes the value and
   the gradient together, in one evaluation (§4).
2. **The distance.** In `glsl/library/shapes/variety.glsl`, `varietyDistance` passes
   the value and gradient length to `estimateVarietyDistance`.
   The first-order estimate is the value divided by the gradient length.
   The marcher takes a smaller step to reduce the risk of overshooting.
3. **Extent.** The equation may describe a bounded or unbounded surface.
   Use `clip:` to restrict the part you draw. A `bound:` is optional and
   must enclose the geometry you intend to render.
4. **Its thickness.** A sheet is infinitely thin. Use `.shell(t)` to give
   it a wall extending `t` on each side, or `.shell({inward, outward})`
   to choose the two widths independently.

Which of the three it is follows from how it is used, not from a setting:

| written as | it is |
|---|---|
| the `shape:` of a `solid` | the solid where the value is negative |
| the `shape:` of a `surface` | the surface itself, with a front and a back |
| `.shell({...})`, in a `solid` | a skin around the surface |

In every case the object's own distance stays signed, and `abs()` appears
only where the ray is marched ([generator.md](generator.md) §2.4). The sign
is the face and the gradient is the normal.

### Wall thickness

For a plane `variety('7*x')`, the point at x = 0.1 has value 0.7 and
gradient length 7. Divide to get the distance, 0.1. On a curved surface
the same calculation gives a first-order estimate.

`varietyShell` places the walls where this estimate reaches the requested
widths. With `v = F − level` and `g = length(∇F)`, the wall keeps
`−inward*g ≤ v ≤ outward*g`. Only then does the marcher shorten its step.
This uses one evaluation of the equation and its gradient. A floor of
0.001 on `g` keeps the two thresholds distinct where the gradient vanishes.
Expect less accurate widths near those points and where a wall is thick
compared with the local radius of curvature.

Use `variety(...).shell(t).intersect(ball)` to cut the wall open.
Reversing the order shells the clipping sphere too. Once the field has
changed, the original gradient no longer describes the whole shape.

---

## 2 · Where a formula comes from

Browse the [library by mathematical family](../glsl/library/shapes/varieties/README.md)
or run `npm run gen -- --catalogue` for names and parameter defaults.
For a custom formula, copy [tangle.glsl](../render-tests/equations/tangle.glsl)
beside your scene and import it as raw GLSL.

```js
import {varieties, formulas, variety} from '../../../js/scenegen/index.js';
import source from './tangle.glsl?raw';

const {tangle} = formulas(source);

varieties.kummer({view: 'affine', params: {muSqr: 1.5}})
tangle({params: {c}})
variety('x^3 + y^3 + z^3 - 3*a*x*y*z', {params: {a}})
variety(glsl`...`)
```

Use `.scale(s)` as for any other shape. The generator evaluates the formula
at `p/s` and multiplies the estimated distance by `s`. Doubling `s` doubles
the size of the surface. Use a positive number or a float knob with a
positive minimum for uniform scaling. In `.scale(s).shell(t)` the equation
uses `t/s` in local coordinates. In `.shell(t).scale(s)` the wall grows
with the shape.

`level` is a number or a float knob. For a field F the surface is F = level
and the solid is F < level. The shift leaves the gradient unchanged. It
happens after the choice of coordinates, so a nonzero level on the sphere
need not describe a projective surface. To add a physical wall around a
level set, use `.shell()`. Equal changes in F can span different distances.

`params` gives a value to each parameter of the formula after its
coordinates: a number, or a knob. A knob there is a coefficient of the
equation, so moving it changes which surface this is.

---

### Curvature and the Gauss map

Run `npm run dev curvature` for a Dupin cyclide or `npm run dev curvatureLattice`
for a periodic level set. Teal marks negative Gaussian curvature, coral
marks positive curvature and gold traces a narrow band around K = 0.
Switch off one sign to expose the other. The band width is measured in
units of K, so its width on the surface varies. The Color field menu and contour count leave
the gold band and the sign filters tied to K.

```js
import {surface, varieties, glsl} from '../../../js/scenegen/index.js';
import {curvature, colorRamp, matte} from '../../../js/presets/index.js';

const paint = matte({diffuse: colorRamp(curvature.mean, {
    min: -1, max: 1, from: [0.02,0.2,0.5], to: [0.85,0.22,0.03],
})});
const saddles = surface('saddles', {
    shape: varieties.dupinCyclide(),
    keep: curvature.negative,
    front: paint, back: paint,
});
```

Use `keep: curvature.positive` to remove the saddle regions. Omit `keep`
to show the entire sheet. A predicate can also combine fields, for example
```js
keep: glsl`geometryData.regular && abs(geometryData.H) < 0.1`
```

| Preset | GLSL value | Meaning |
| --- | --- | --- |
| `curvature.gaussian` | `geometryData.K` | Product of the two principal curvatures |
| `curvature.mean` | `geometryData.H` | Half their sum |
| `curvature.kMin`, `curvature.kMax` | `geometryData.kMin`, `geometryData.kMax` | Ordered principal curvatures |
| `curvature.curvedness` | `geometryData.curvedness` | RMS of the principal curvatures |
| `curvature.shapeIndex` | `geometryData.shapeIndex` | Signed shape in [−1, 1], independent of uniform scale |
| `curvature.dirMin`, `curvature.dirMax` | `geometryData.dirMin`, `geometryData.dirMax` | Principal axes in local coordinates |
| `curvature.hasDirections` | | Whether the axes are numerically distinct |
| `curvature.normal` | `geometryData.normal` | Unit gradient, the Gauss map |
| `curvature.regular` | `geometryData.regular` | Nonzero gradient and usable numerical result |

Write d = (kMax − kMin)/2. The shape index is 2 atan2(H,d)/π.
An outward sphere reads +1, a cylinder +½ and a balanced saddle 0.
A plane also returns 0 by convention. Use curvedness to distinguish it.
Negating the equation reverses the index and swaps the two axes.
The axes are unoriented. Use absolute or squared dot products to avoid
sign seams. Both directions return zero when d ≤ 0.00001 times curvedness,
including at umbilics. These are local directions, not integrated curves.

Try `npm run dev principalGallery`. The outer rings measure absolute
alignment with a movable pole. The middle ring shows shape index.
In `porcelainQuartic`, `diverging(curvature.shapeIndex, {negative, zero, positive})`
blends three RGB colors. The optional positive `extent` sets where the
two outer colors saturate (default 1). The gold contours use the same
field. In the two curvature studies, **Contours per unit** applies to
the four scalar modes before color contrast. Zero turns contours off.

The normal points toward increasing F on both faces. We use dN, so
F = x² + y² + z² − R² gives H = 1/R and K = 1/R². Negating F reverses
the normal and H and preserves K. At a singular point these quantities
are undefined. Failed evaluations return zero fields with `regular` false.
Both sign predicates exclude them. Near a singularity even a small
march error can change the values appreciably.

When a material or filter asks for geometry, the generator emits a
second version of the equation with second-order derivatives
([curvature.glsl](../glsl/library/math/curvature.glsl)). In an orthonormal
tangent basis U the matrix is Uᵀ Hess(F) U / |∇F|. Its determinant,
half trace and eigenvalues give K, H and the principal curvatures.
This works with parsed equations and formulas, including stereographic
projection. A hand-written GLSL value and gradient lacks the Hessian.

Measurements belong to the original variety in local coordinates.
Uniform `.scale(s)` divides H by s and K by s².
Object placement and later shape operations such as shelling or warping
carry the original data along. They do not recompute world-space curvature.

### Real ADE singularities

Import [`ade`](../js/presets/ade.js) from `js/presets/index.js`. It writes
a polynomial for the requested type and passes it to `variety()`. The
rank and signs are fixed when building the scene. Use numbers or float
knobs for `.scale(s)` and `level` as above.

```js
ade('A1')                              // x² + y² − z² = 0
ade('D4', {signs: [1,1]})              // x² + y²z + z³ = 0
ade('E7', {level: 0.03}).scale(0.9)    // evaluate at q/0.9
```

The [Du Val types](https://mreid.warwick.ac.uk/surf/more/DuVal.pdf#page=5)
describe complex singularities. For the real pictures, `signs: [s,t]`
gives each of the last two terms a coefficient of +1 or −1.
The default is `[1,-1]`. Some choices are equivalent after changing
coordinates. Others have very different real zero sets. For example,
A1 with two plus signs has only the origin at level zero.

| Type | Field F | Example |
| --- | --- | --- |
| Aₙ, n ≥ 1 | x² + s y² + t zⁿ⁺¹ | [A1, A2 and split A3](../scenes/adeA/src/scene.js) |
| Dₙ, n ≥ 4 | x² + s y²z + t zⁿ⁻¹ | [Two D4 forms and D5](../scenes/adeD/src/scene.js) |
| E6 | x² + s y³ + t z⁴ | [Exceptional family](../scenes/adeE/src/scene.js) |
| E7 | x² + s y³ + t yz³ | |
| E8 | x² + s y³ + t z⁵ | |

The [node study](../scenes/nodeSmoothing/src/scene.js) keeps the outer
levels at −0.115 and +0.115. Drag the middle level from negative to
positive. The two sheets of x² + y² − z² = level meet at a cone and
then open into a neck. Near the singular point the gradient vanishes,
so the distance estimate loses accuracy. Very small features can disappear.

**Links only** isolates a narrow band just inside the sphere. At level
zero the outer edge is the real link F = 0 on that sphere in R³.
At other levels the band shows a section of the smoothing. Shrinking the
sphere can make this section empty. These curves on a two-sphere are
distinct from the [Milnor links](../scenes/milnorLinks/src/scene.js) in S³.

For D4 write x² = −z(y² ± z²). With the plus sign only the half-plane
z ≤ 0 contributes. With the minus sign the lines z = 0 and y = ±z
divide the yz plane into six sectors, of which three contribute.
On the sphere each contributing sector gives two arcs, one for each
sign of x, joined at their endpoints. This accounts for one loop versus three.

### Discriminants and caustics

Here a point `(x,y,z)` records three controls. The surface marks where
roots coincide or a map has a critical value. The four formulas in
[discriminants.glsl](../glsl/library/shapes/varieties/discriminants.glsl) use
rescaled coordinates to keep the coefficients small.

| Scene and formula | Condition |
| --- | --- |
| `cuspidalEdge` | The cubic t³ − 3xt + 2y has a repeated root. Each horizontal section is y² = x³. |
| `swallowtail` | The quartic t⁴ − 2zt² + xt + y has a repeated root. For z > 0 the crossing at (0,z²) has two double roots and each cusp has a triple root. |
| `ellipticUmbilic` | (x,y) = (u² − v² + 2zu, −2uv + 2zv) where u² + v² = z². The three-cusped deltoid shrinks to a point at z = 0. |
| `hyperbolicUmbilic` | (x,y) = (u² + 2zv, v² + 2zu) where uv = z². At z = 0 the critical values lie on the two nonnegative coordinate rays. |

Try `npm run dev swallowtail`. Turn on **Section only** and sweep
**Section z** through zero to see a loop form. **Band half width**
sets the thickness of the gold slice. **Sphere radius** limits the
visible portion, so sections near the poles may be empty.

The implicit equations include the whole algebraic closure. Two scenes
clip away extra real points within the available window (radius ≤ 1.8).
For the swallowtail at z < 0, (0,z²) gives a pair of double complex
roots. A repeated real root t satisfies x = 4t(z − t²) and
y = 3t⁴ − 2zt², so |t| < 1 and y ≤ |x| there.
For the hyperbolic umbilic the polynomial also vanishes on the negative
axes at z = 0. With M = max(|u|,|v|), the map gives M² ≤ 1.8 + 3.6M,
so M < 4.5 and both x and y are at least −9|z|. These inequalities
keep the real branches while excluding the extraneous points.

### Character varieties

The [trace cubics](../glsl/library/shapes/varieties/character.glsl) follow
[Goldman, §§1.5.2–3](https://math.umd.edu/~wmg/mcgdynamics.pdf#page=11).
The scenes draw the real points of the equations. The gold rims in the two
clipped views mark the viewing sphere.

```js
varieties.markoff({level: 4})
varieties.goldman({params: {a: 0.85, b: 0.85, c: 0.85, d: 0.85}})
```

**One-holed torus.** Let x, y, z be the traces of X, Y and XY in SL(2).
The [Markoff scene](../scenes/markoff/src/scene.js) varies the level
k = x² + y² + z² − xyz. The boundary trace is k − 2. At k = 0 the
origin is an isolated point, so it need not appear in a render.
For 0 < k < 4 a compact component sits between four outer sheets.
At k = 4 they meet at the four sign choices of (±2, ±2, ±2) with
xyz = 8. This is Cayley's cubic in rescaled, reflected coordinates.
Try k = 3.75, 4 and 4.25 to see the four necks open.

**Vieta orbit.** Holding y and z fixed gives a quadratic in x. The two
roots sum to yz, so replacing x by yz − x preserves k. The other two
coordinates work cyclically. The [orbit study](../scenes/vietaOrbit/src/scene.js)
starts at (1.84, 0.57, 1.04) in red and marks the images in gold.
The slider includes words up to length n, skipping immediate reversals.
There are 3·2ⁿ − 2 entries including the seed, and their marks can overlap.
The cube cut isolates the compact component because at x = ±2 the level
is 4 + (y ∓ z)², and likewise for the other faces.

**Four-holed sphere.** Take ABCD = I. The [Goldman scene](../scenes/goldman/src/scene.js)
varies the four boundary traces a, b, c, d. The coordinates are the traces
of AB, BC and CA. The moving gold stripe follows a section of constant
trace of AB. Set all four boundary traces to zero to recover Markoff
level 4 with z reflected. Some boundary choices move branches outside the
fixed viewing sphere.

The older `goldman` function omitted −d² from its constant. To reproduce
that earlier zero set with fixed d, use the corrected formula at `level: d*d`.

### Dupin cyclides

[Two implicit equations](../glsl/library/shapes/varieties/cyclides.glsl) describe
cyclides. Use the first to set the proportions directly.

```js
varieties.dupinCyclide({params: {a: 1, c: 0.34, mu: 0.52}})
varieties.invertedTorus({params: {ringRadius: 1, tubeRadius: 0.375, offset: 0.625}})
```

For the [normal form](https://bpb-us-w2.wpmucdn.com/sites.uab.edu/dist/7/70/files/2019/12/intersectionSweptSurfCAGD.pdf#page=5)
choose a focal ellipse with semimajor axis a and foci at ±c along x.
Then b² = a² − c², with 0 ≤ c < a. At c = 0 the equation reduces to the
ordinary torus quartic. At z = 0 it factors into two circles centered at
±c with radii |a ∓ μ|. This makes the shape transitions easy to see.

The [family study](../scenes/cyclideFamily/src/scene.js) uses a = 1 and c = 0.4
before resizing each object to fit. Vary the middle offset μ through
the horn (0 < μ < c), ring (c < μ < a) and spindle (μ > a). At the
transition values the gradient can vanish. The spindle cut reveals the
inner sheet. Move the cut to 1.1 to see the whole spindle.

The [enamel scene](../scenes/cyclide/src/scene.js) stays in the regular ring
range. At a hit put h = (ax − cμ, by). The arguments of the two vectors
h and (b² − |h|, bz) label the two families of principal circles. Holding
one angle fixed traces a curvature circle. The inlay uses those angles
only for shading. Its width is a fraction of a tile.

The [inversion scene](../scenes/invertedTorus/src/scene.js) moves a torus
with radii R > r > 0 to (−offset, 0, 0) before unit inversion. Clearing
the denominator gives a polynomial with leading coefficient
((offset − R)² − r²)((offset + R)² − r²) on |p|⁴. For positive offsets
R ± r the inversion center lies on the torus and the equation drops to
a cubic. Try 0.625 and 1.375 in the example. A spherical clip keeps
the unbounded surface in view.

### Minimal surfaces and periodic approximations

The [classical equations](../glsl/library/shapes/varieties/minimal.glsl) give minimal
surfaces at level zero. Keep a finite clip around the examples with
exponential growth. Large scaled coordinates can overflow GPU floats.

- [Catenoid and helicoid](../scenes/catenoidHelicoidStudy/src/scene.js) share
  the z axis before rotation. At scale s the catenoid waist radius is s
  and the helicoid rises 2πs per turn.
- [Scherk's surfaces](../scenes/scherk/src/scene.js) compare the doubly
  periodic extension of the graph with the singly periodic saddle tower.
- `varieties.enneper()` gives the degree-nine polynomial. Its gradient
  vanishes even on the smooth diagonals at z = 0. For a picture of the
  sheet use [`lib.enneper({size: 1})`](minimal-surfaces.md#3-enneper-surface).

The [periodic fields](../glsl/library/shapes/varieties/periodic.glsl) are short
Fourier approximations. Even at level zero their mean curvature generally
varies. Each repeats after 2πs along each local axis. The examples show,
from left to right, [Schwarz P, Schwarz D and gyroid](../scenes/periodicSurfaces/src/scene.js)
and [Neovius, I-WP, Fischer–Koch S and Lidinoid](../scenes/periodicLace/src/scene.js).
The same numerical level has a different effect in each field. The higher
harmonics follow [RegionTPMS, Table 1](https://doi.org/10.1016/j.softx.2021.100835).

## 3 · Writing a formula

A formula is an ordinary float GLSL function. It can be pasted into any
shader and it will run:

```glsl
//@default kummer.muSqr 1.5
float kummer(float x, float y, float z, float w, float muSqr){
    float lambda = (3.0*muSqr - 1.0)/(3.0 - muSqr);
    float s2 = sqrt(2.0);
    float p = z - w + x*s2;
    ...
    float fmu = x*x + y*y + z*z - muSqr*w*w;
    return fmu*fmu - lambda*p*q*r*s;
}
```

- Its first parameters are `float x, float y, float z`, or those and
  `float w`. Any after that are the formula's own, and a scene sets them
  with `params`.
- `//@default <formula>.<parameter> <value>` gives a parameter a value for a
  scene that sets none.
- The body is straight-line: `float a = ...;`, `a = ...;`, and a `return`.
  It may use `+ - * /`, brackets, and `sqrt sin cos tan exp sinh cosh`. An equation
  written as text in a scene may also use `^` with a nonnegative integer.
  Write `(x^2)^3` or `x^8` instead of chaining powers as `x^2^3`.
- There are no loops, no branches and no calls to other functions. A formula
  that needs one is written by hand (§5).

A file may hold several formulas. Each is known by its name, so no two in the
library may share one.

The formula files are never compiled as they stand. Only the translation is
(§4).

### Three coordinates or four

**What a formula can show is decided by its parameters, never by its body.**

- A formula in `x, y, z` is drawn where it is. That is its only view.
- A formula in `x, y, z, w` is homogeneous: a surface in projective space.
  It has two views. `'stereo'` (the default) draws all of it: the point is
  lifted to the 3-sphere and the formula evaluated there, which shows the
  double cover of the projective surface. `'affine'` shows the part where
  `w = 1`.

There is no step that turns a three-coordinate formula into a
four-coordinate one. Only a plain polynomial has a degree to homogenize by,
and a feature that works for some bodies and not others is the kind of thing
this design avoids. To see the stereo view, write the homogeneous form, which
is how these surfaces are published anyway.

Going the other way is always possible, since putting `w = 1` works for any
body. That is why four coordinates give both views.

---

## 4 · The translation

`js/scenegen/equations.js` writes the same function over dual numbers. A dual
number is a `vec4`: the value, then its three partial derivatives. Every
quantity that depends on the point becomes one, and the arithmetic on them is
in `glsl/library/math/dualNumbers.glsl` (`dMul`, `dSqr`, `dDiv`, `dInv`,
`dSqrt`, `dSin`, `dCos`, `dTan`, `dExp`, `dSinh`, `dCosh`):

```glsl
vec4 kummer(vec4 x, vec4 y, vec4 z, vec4 w, float muSqr){
    float lambda = (3.0*muSqr - 1.0)/(3.0 - muSqr);
    float s2 = sqrt(2.0);
    vec4 p = z - w + x*s2;
    ...
    vec4 fmu = dSqr(x) + dSqr(y) + dSqr(z) - dMul(muSqr*w, w);
    return dSqr(fmu) - dMul(dMul(dMul(lambda*p, q), r), s);
}
```

The coefficients `lambda` and `s2` stay floats. Each assignment takes its
type from the expression on the right. If a variable changes from a float
to a dual number or back, the translator introduces a fresh local.
A product like `x*x` uses the square rule `dSqr(x)`. The grouping of
`muSqr*w*w` stays as written.

Each object that uses the formula gets a small function that starts the
coordinates off and calls it. The affine view of a four-coordinate formula:

```glsl
vec4 data_chart(vec3 p){
    vec4 x = vec4(p.x, 1.0, 0.0, 0.0);
    vec4 y = vec4(p.y, 0.0, 1.0, 0.0);
    vec4 z = vec4(p.z, 0.0, 0.0, 1.0);
    vec4 w = vec4(1.0, 0.0, 0.0, 0.0);  //the affine patch: w = 1
    vec4 v = kummer(x, y, z, w, 1.5);
    return v.yzwx;
}
```

and the stereo view, where `invStereo` lifts the three to four:

```glsl
vec4 data_cover(vec3 p){
    vec4 x, y, z, w;
    invStereo(vec4(p.x, 1.0, 0.0, 0.0),
              vec4(p.y, 0.0, 1.0, 0.0),
              vec4(p.z, 0.0, 0.0, 1.0), x, y, z, w);
    vec4 v = kummer(x, y, z, w, 1.5);
    return v.yzwx;
}
```

Both return `vec4(gradient, value)`, which is what `varietyDistance` takes.

A translated formula is written once in a scene however many objects use it.
One from the library goes ahead of all the objects; one from a file beside
the scene goes in front of the first object that uses it. Two different
formulas under one name are refused.

An equation written as text has no function of its own: it is written
straight into the object's `data_` function.

---

## 5 · When it is not an equation

`` variety(glsl`...`) `` takes the body of `vec4 data(vec3 p)` directly. It
returns `vec4(gradient, value)` and does its own arithmetic. This is for a
formula with a loop or a branch, or a distance estimate that is not an
equation. `view` does not apply to it.

---

## 6 · The test

```
npm run gen -- --equations        (or: node render-tests/equations/check.mjs)
```

For every formula in the library and the standalone tangle cube, it
translates the formula, then *runs the translated GLSL text*, with GLSL's own
rules for `vec4` arithmetic, and compares with the float original at 200
random points:

- the value
- the gradient, against the original differentiated numerically
- for a formula in four coordinates, that it is homogeneous: `F(t*p)` must be
  `t^d * F(p)` for one whole number `d`

---

## 7 · Decided, and left out

- **Formulas are plain float GLSL, in `.glsl` files.** *Rejected:* formulas as
  strings in JS, in a notation of their own. A formula in GLSL can be read,
  highlighted, pasted into a shader, and checked against its translation.
- **The translator is small and reads straight-line formulas only.** The one
  before it was a second compiler: loops, branches, helper functions, and a
  JS interpreter of its own for checking. One formula file needed all that
  (the Chebyshev family, with a loop, a whole-number parameter and a shared
  helper), and it was removed. You can write the Chmutov quartic directly
  as `variety('8*x^4 - 8*x^2 + 8*y^4 - 8*y^2 + 8*z^4 - 8*z^2 + 4')`.
- **Dual numbers, not finite differences.** They are exact, and one
  evaluation gives the value and all three derivatives.
- **Dual numbers, not a formula for the gradient worked out by algebra.** The
  product rule swells on a surface of degree twelve; forward mode costs a
  fixed multiple of the original.
- **No homogenizing** (§3).
- **The cubic-surface scenes are not varieties.** A general cubic's twenty
  coefficients are data produced by another program, not a formula, and one
  evaluation there feeds five regions. They are shapes of their own, in files
  beside their scenes.
- **Not built:** turning the 3-sphere before the formula is evaluated (the
  stereo `data_` function is where it would go); projections other than
  these two; a variety with one face, such as a Möbius band.

The mathematics of the surfaces themselves, with the published forms and
their sources, is in `glsl/library/shapes/varieties/formula-reference.md`.
