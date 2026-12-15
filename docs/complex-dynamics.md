# Complex dynamics

Run a scene with `npm run dev julia`, substituting any of the names below.

| Scene | What to explore |
| --- | --- |
| `mandelbrot` | Vary c across the plane with seed 0. Zoom in powers of two and increase the iteration budget near the boundary. |
| `julia` | Vary the seed across the plane. Move the two components of c, or set c = 0 to recover the unit circle as the Julia set. |
| `mandelbrotCutout` | A raised Mandelbrot solid with enamel faces and gold sides. |
| `juliaCutout` | A raised Julia solid. Change c from i to 0 to turn the branching shape into a disk. |
| `newtonBasins` | Stereographic coordinates on a sphere. Color identifies the root of z³ − 1 and bands record iteration count. |
| `juliaStack` | Change the upper cut height, the parameter path and the number of iterates. |
| `newtonLantern` | A hanging shade casts a Newton fractal onto plaster. |
| `mandelbrotRelief` | Eight stacked cutouts turn escape time into elevation. |

## Light and relief

In [Newton lantern](../scenes/newtonLantern/src/scene.js), the openings
pass light from a small sphere inside the shade. Watch the floor while
turning the shade. Increase **Source radius** to soften the shadow at
constant total light output. Use the path-traced view to see the projection.

With **Open slow orbits** enabled, points that need at least **Lace
threshold** Newton steps are holes. Increasing the threshold narrows
the glowing bands. Switch it off and choose **Open basin** to remove
one root's entire basin instead. Small polar caps stay intact in both modes.

In [Mandelbrot relief](../scenes/mandelbrotRelief/src/scene.js), the
layers retain parameters whose critical orbits stay within radius 4
for 3, 4, 5, 6, 8, 11, 16 and 26 iterations, from bottom to top.
Raise **Terrace height** to exaggerate the steps. **Trace periods 1 and 2**
outlines the main cardioid and period-two disk on the upper layer.
These analytic curves let you compare the central components with
the finite escape-time approximation.

## Coloring and filtering

The [presets](../js/presets/dynamics.js) generate GLSL expressions. Each
complex argument accepts a pair of numbers, a vec2 knob or a GLSL vec2.
Add `complexDynamics` once to the scene's GLSL list, before functions
that use its types. A Julia stack includes the same code automatically.

```js
import {scene, surface, lib, glsl} from '../../../js/scenegen/index.js';
import {complexDynamics, julia, light} from '../../../js/presets/index.js';

const orbit = julia(glsl`q.xy`, [-0.8, 0.156], 180);
const ink = light({emit: glsl`shadeOrbit(${orbit})`});
export default scene({
    glsl: [complexDynamics, glsl`
        vec3 shadeOrbit(QuadraticOrbit o){
            if(!o.escaped) return vec3(0.005);
            return 0.5 + 0.5*cos(0.6*o.smoothSteps + vec3(0.,2.,4.));
        }
    `],
    objects: [surface('printPlane', {
        shape: lib.halfSpace({normal: [0,0,1]}), front: ink, back: ink,
    })],
});
```

Use `mandelbrot(c, iterations)` for `julia([0,0], c, iterations)`.
Both iterate f(z) = z² + c. The result exposes the final `z`, integer
`steps`, `escaped`, a continuous escape count `smoothSteps` for coloring,
and `trap`, the closest approach to zero among iterated images. The trap
always includes the first image, even when the seed already escaped.
The escape radius R ≥ 2 satisfies R² − |c| ≥ R. A point outside it escapes.
Reaching the budget without escape leaves membership undecided.
The portraits use shader floats, so deep zooms eventually lose detail.

For a surface filter, use the same orbit expression in the object's
`keep` option. For example, the following keeps points that survive
the iteration budget, with resolution limited by the march tolerance.

```js
keep: glsl`!${orbit}.escaped`
```

`newtonCubic(z, iterations)` iterates (2z + 1/z²)/3. The resulting
`NewtonOrbit` has `z`, `steps` and `root`. Roots 0, 1, 2 run counterclockwise
from 1. The shader accepts a root within 0.0001 and returns −1 for
unresolved orbits or points within 1e−8 of the pole.

## Piercing the Newton sphere

In `newtonBasins`, turn off **Teal basin** and **Blue basin** to isolate
the basin of 1. Each switch controls a whole basin, including all its
disconnected pieces. The sphere is a two-sided sheet. The gold interior
is the back face seen through the holes. There is no solid wall at the
cut edges. With all three switches on, unresolved points appear dark.
When filtering, only points assigned to a selected root survive.

## Raised cutouts

```js
import {mandelbrotCutout, juliaCutout} from '../../../js/presets/index.js';

const parameterSet = mandelbrotCutout({iterations: 32, halfDepth: 0.105});
const branches = juliaCutout({c: [0,1], iterations: 10, halfDepth: 0.076});
```

Use either shape with `solid()`. In local coordinates each includes
the slab |z| ≤ halfDepth where the last iterate has modulus at most 4.
For Mandelbrot, x + iy supplies the parameter and the seed is 0.
For Julia, x + iy supplies the seed and the parameter is fixed.
The same disk estimate used by the Julia stack bounds the lateral step.
The initial disk error is zero for the fixed seed and r for a varying seed.

These are finite approximations. At c = i the critical orbit visits
0, i, −1 + i, −i, then −1 + i again. The finite cutoff gives the
branches width. Raising the iteration count can make them thinner
than the march tolerance. Lower it for a faster preview.
**Half thickness** changes the extrusion, while **Lift above floor**
changes the clearance independently. The example keeps a small
numerical gap at zero lift to separate the floor and bottom face.

## Three-dimensional Julia stack

```js
const shape = juliaStack({center: [-0.1,0.34], slope: [0.62,0.22], iterations: 6});
```

At height h the complex parameter is c = center + h slope. The implicit
sheet is |f_cⁿ(x + iy)| = 4, where n is the number of compositions.
These finite lemniscates approach the Julia boundary for the displayed
parameter range. When c = 0 the radius is exactly 4 raised to 1/2ⁿ.
Use a local clip to limit the height. Materials can read c as
`parameterData`.

The [distance estimator](../glsl/library/shapes/sdf/fractals/dynamics.glsl) propagates
a disk enclosing the images of nearby points. For a candidate ball of
radius r, the initial error is r. At each iteration a bound e becomes
(2|z| + e)e + |slope|r, by expanding the perturbed square. Scaling r and
e down together preserves the bound. This gives a conservative march
step in exact arithmetic, including near critical points. A second pass
with a smaller ball tightens the estimate near the sheet.

Each march step costs up to two orbit evaluations. Start with 4–6
iterations. Higher orders can produce detail below the march tolerance
and very small steps that exhaust the step budget.
