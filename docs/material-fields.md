# Material fields

How a material stops being a constant and becomes a *field*: something that
varies over the surface of an object. As built, December 2026. (This file
replaces an older note describing the pre-rewrite `applyMaterial` idiom; git
history has it.)

Companions: [material-system.md](material-system.md) (the model),
[scene-authoring.md](scene-authoring.md) §6 (how a scene writes a material),
[shape-data.md](shape-data.md) (the shape's own data),
[curved-light-scenegen.md](curved-light-scenegen.md) (the one *volume* field).

---

## Materials workshop

[Twelve trefoils](../scenes/materialPortrait/src/scene.js) shows all twelve
finishes on the same knot. Run `npm run dev materialPortrait` and vary
**Pattern scale**. The back row shows the four woods, the middle row the
building stones and the front row the gems and ceramics.

For the two archived comparisons, run `npm run dev materialPlates` or
`npm run dev materialTrefoils`. Both [studies](../scenes/shared/studies/materialStudy.js)
share the same lighting, sample positions and controls. Read each row from left to right.

| Row | Finishes |
|---|---|
| Top | Marble, concrete, agate, lapis |
| Middle | Slate, celadon, stoneware, granite |
| Bottom | Walnut, maple, oak, burl |

Run `npm run dev materialWorkshop` to see the [sample board](../scenes/materialWorkshop/src/scene.js).
Drag **Slice through grain**. The rounded edges and the insides of the holes sample the same three-dimensional pattern as the faces.

![Wood and stone samples](gallery/materialWorkshop.png)

Use a preset as the material on a solid. Numbers can also be scene knobs.

```js
import {walnut} from '../../../js/presets/index.js';

const board = walnut({ringsPerUnit: 8, figure: 0.4, roughness: 0.27});
```

### Reading a finish

A finish is an ordinary material, so its fields can be read and handed to
another material. `walnut(cut).surface.diffuse` is its color expression.
With `textured: true`, `.surface.roughness` follows the grain, and a finish
built with `bump` has `.bump.pattern`, its height expression. All of them
share the cut, and only the fields you use add calls and controls to the
generated scene.

For a translucent stone, start with the complete finish. In
[Honey agate](../scenes/honeyAgate/src/scene.js), the agate preset supplies
the polished surface and the scene adds scattering. Giving `depth` without a
`tint` makes light inside the stone fade toward the color of the band it
entered through. The tracer samples that color at the [boundary](#volume-fields).

```js
import {agate} from '../../../js/presets/index.js';

const honey = agate({bands: 11, scale: 1.35, roughness: 0.075}).with({
    transmit: 0.62, ior: 1.48, meanFreePath: 0.22, scatter: 1,
    depth: 0.82,
});
```

To use `tint` with `depth` for a chosen color, see [volume fields](#volume-fields).
`depth` and `absorb` cannot be combined.

[One grain, three finishes](../scenes/walnutLayers/src/scene.js)
holds the color fixed by reading `wood.surface.diffuse`, then adds roughness
variation from `wood.surface.roughness` and finally the full relief.

### Texture and bump

`textured: true` varies the roughness across the grain. On walnut and maple
it also darkens the pores. `bump` tilts the shading normal independently.
Both options use the same height function. Neither changes the silhouette.

```js
const smooth = walnut();
const pores = walnut({textured: true});
const relief = walnut({bump: 0.002});
const both = walnut({textured: true, bump: 0.002});
```

`textured: true` selects the full finish. A custom `bump: {pattern, depth}`
replaces the relief. To remove relief while keeping the finish use
`.with({bump: null})`.

### Inside a preset

Follow lapis through the three layers.

1. [GLSL](../glsl/library/materials/lapis.glsl) computes the folded rock,
   calcite veins and positions of pyrite grains.
2. The [recipe](../js/presets/procedural.js) binds the coordinates and
   controls once, supplying color, relief, roughness and the pyrite mask.
3. The [finished material](../js/presets/procedural.js) combines the polished
   blue stone and gold reflector with `.where()`. To change the metal, edit the pyrite branch in `lapis()`. To move the flecks, edit `lapisPyrite()`.

### Recipe controls

Every shader can call the color functions directly, for example
`oakColor(q, 9.0, 0.8)`. Each link opens the entire color function. The values are the defaults.

| Recipe | Controls |
|---|---|
| [Marble](../glsl/library/materials/marble.glsl) | `width: 0.035` sets seam width as a fraction of a layer. `folding: 0.55` bends the layers. |
| [Concrete](../glsl/library/materials/concrete.glsl) | `pores: 0.2` sets the size of air marks. `aggregate: 0.32` controls chip contrast. Zero either one to isolate the other. |
| [Agate](../glsl/library/materials/agate.glsl) | `bands: 12` controls band density along the growth direction. `distortion: 0.32` bends the cavity. |
| [Granite](../glsl/library/materials/granite.glsl) | `grains: 14` sets crystal density along each axis. Raise the `mica: 0.25` threshold for more dark inclusions. |
| [Walnut](../glsl/library/materials/walnut.glsl) | `ringsPerUnit: 11` and `figure: 0.75` control ring spacing and the arch of the grain. |
| [Maple](../glsl/library/materials/maple.glsl) | `ringsPerUnit: 16` and `figure: 0.7` control fine rings and curly cross-grain stripes. |
| [oak](../glsl/library/materials/oak.glsl) | `ringsPerUnit: 9` spaces the porous growth bands. `rays: 0.8` brings out radial flecks that cross them. |
| [Slate](../glsl/library/materials/slate.glsl) | `layers: 18` sets the number of sheets per unit of depth. `contrast: 1` controls the visibility of the grain and broken edges. Zero gives a uniform slab. |

All eight evaluate `color((point - offset) / scale, …) * pigment` in linear RGB.
The default `point` is the local hit `q`. Use world coordinates `p` for a continuous pattern across separate objects.
The trunk runs along x in each wood. For end grain on an xy face use ``point: glsl`q.zyx` ``.
A larger positive `scale` enlarges every feature together.
Use a three-component `offset` to choose a cut and `pigment` to multiply the color.
Adjust `gloss` for reflection strength and `roughness` for blur.
These are opaque surface finishes. Concrete pinholes are a color effect.
The [agate recipe](../glsl/library/materials/agate.glsl) separates the cavity coordinate
`agateRadius(q, distortion)` from the pigment. Two offset growth fronts give
the bands a crease. Varying the deposition rate with depth changes their widths.
The same coordinate can be evaluated anywhere in the solid, though the tracer
currently samples absorption only at boundaries (see [volume fields](#volume-fields)).

### Two ways to build a stone preset

Run `npm run dev stoneSlab` and compare **Agate (smooth)** with **Agate (textured)**.
Both show the same slice. Switch off **Stone color** to examine the window
reflection. Set **Bump depth** to zero to see roughness alone, or set
**Mineral roughness** to zero to see the bump alone. Watch the reflected window frame bend while the edge of the slab stays straight.

For a polished stone, start with [marble.glsl](../glsl/library/materials/marble.glsl).
One RGB function draws the veins. The shape stays smooth and the polish
is uniform. A plain call to any of the stone presets works this way, with
one extra detail for lapis, where the pyrite reflects like metal.

For a textured stone, read [granite.glsl](../glsl/library/materials/granite.glsl).
Follow the `dark` output of `graniteMinerals`. It darkens the mica in
`graniteColor` and sets the depth of a pit in `graniteHeight`. The
[preset](../js/presets/procedural.js) uses that height to make the recess
rougher. All three effects follow a change of scale or cut.

```js
import {lib, solid} from '../../../js/scenegen/index.js';
import {marble, granite} from '../../../js/presets/index.js';

const block = lib.box({halfSize: [1,0.2,0.7]}).round(0.04);
const smooth = solid('marbleBlock', {at: [-1.2,0.24,0], shape: block, material: marble()});
const textured = solid('graniteBlock', {
    at: [1.2,0.24,0], shape: block,
    material: granite({scale: 1.4, grains: 10, mica: 0.31, textured: true, bump: 0.003}),
});
```

The material samples the height at the hit and two nearby points to tilt
the shading normal. This leaves the intersections, silhouette and shadow
boundary alone. Setting depth to zero leaves the pigment and roughness unchanged.

| Preset | What drives the relief and roughness |
|---|---|
| [Granite](../glsl/library/materials/granite.glsl) | Mica pits and variations in the host rock |
| [Slate](../glsl/library/materials/slate.glsl) | Each sheet has one random tone. The height blends adjacent sheets across a narrow ledge. |
| [Lapis](../glsl/library/materials/lapis.glsl) | Softer calcite seams that taper with vein width. Pyrite keeps its metallic finish. |
| [Agate](../glsl/library/materials/agate.glsl) | Optional shallow relief following bands that fade into the core. Use `agate()` for a polished slice. |

To add a textured preset, give its height function the same arguments
as its color function and share the mineral calculation between them.
In the [preset library](../js/presets/procedural.js), supply
an explicit height function and roughness variation, as in
`{height: 'graniteHeight', variation: 0.23}`. The recipe passes
the same `point`, offset, scale and mineral parameters to both functions.
The [finish](../js/presets/procedural.js) uses the base roughness on a smooth
stone and adds the variation in recesses on a textured stone. Positive
heights look recessed at positive depth. Smooth transitions between
minerals keep the reflected highlights from breaking at sharp steps.

### Wood and ceramics

In the [walnut slab study](../scenes/woodSlab/src/scene.js), turn off **Wood color**
and set **Grain depth** and **Grain roughness** to zero. Raise **Grain roughness**
alone to see the window reflection break into bands on a flat face. Set it back
to zero and raise **Grain depth** to see the fine relief. **Grain distortion**
bends the pattern for all three effects together.

The [pepper mill and lid](../scenes/saltAndPepper/src/scene.js) use
`walnut` and `maple` with a bump depth in local units. The open pores pick up
a darker pigment and a rougher finish. The trunk follows local x. Rotate
the solid to turn the grain, or supply a custom `point` to change the cut.

```js
const mill = solid('mill', {
    at: [0,1,0], shape: blank,
    material: walnut({scale: 1.27, figure: 0.56, roughness: 0.24, textured: true, bump: 0.0018}),
});
```

For a custom [bump pattern](scene-authoring.md#bump-mapping), see how the
[sake glaze](../scenes/sakeSet/src/scene.js) uses one expression to vary
the pigment, roughness and shading normal.

Run `npm run dev finishWorkshop` to compare [five shallow dishes](../scenes/finishWorkshop/src/scene.js).
Try **Slice depth** to move the cut through the material. The three woods sit above the two ceramics.

| Recipe | Controls and defaults |
|---|---|
| [oak](../glsl/library/materials/oak.glsl) | `ringsPerUnit: 9` spaces the porous growth bands. `rays: 0.8` brings out radial flecks that cross them. |
| [Walnut](../glsl/library/materials/walnut.glsl) | `ringsPerUnit: 11` and `figure: 0.75` control ring spacing and the arch of the grain. |
| [burl](../glsl/library/materials/burl.glsl) | `ringsPerUnit: 12` sets the layer density. `figure: 0.85` pulls layers into knots around scattered buds. |
| [celadon](../glsl/library/materials/celadon.glsl) | `cells: 5.5` controls the density of the fracture network. `crackle: 0.72` darkens both sizes of cracks. |
| [stoneware](../glsl/library/materials/stoneware.glsl) | `grains: 16` controls spacing. `iron: 0.26` sets the size of the spots and their honey-colored halos. |

For a scene-local decoration, run `npm run dev porcelainStudy`. Its
[cobalt brushwork](../scenes/porcelainStudy/src/porcelain.glsl) repeats curved
stems and tapered leaves on a plate and a trefoil. Change `density` to adjust
the spacing and `cobalt` to change the pigment.

Both ceramics model the glaze with opaque color and gloss.
For a scene-local finish, replace the old `procedural()` and `proceduralMetal()`
with `proceduralColor()` and a material. Pass the cut to the color function
and the optical properties to the material. The former metallic preset
used roughness 0.22, so specify that value to keep its finish.

### Scattering comparison

The [fluted bowls](../scenes/satinPorcelain/src/scene.js) demonstrate how to
use the same roughness expression with `gloss()` and `subsurface()`.
The scene defines both finishes locally.

### Make a scene's own recipe

[Procedural color](../scenes/customColor/src/scene.js) uses `proceduralColor()`
to supply the color of a glossy finish. [A reusable finish](../scenes/customRecipe/src/scene.js)
uses `recipe()` with the same [wave pattern](../scenes/customRecipe/src/waves.glsl).
Call the resulting preset with no arguments for its defaults or supply
`ink` and `bend` to change the pattern on a single tile.


Put one color function in a GLSL file beside the scene. Give it a unique
name, a `vec3` point, then any number of named `float` or `vec3` parameters.
Here is a stripe pattern with an optional groove.

```glsl
float stripesHeight(vec3 q, float spacing){
    return 0.5 + 0.5*cos(2.*PI*q.x / spacing);
}

vec3 stripesColor(vec3 q, float spacing){
    return mix(vec3(0.8), vec3(0.04, 0.1, 0.3), stripesHeight(q, spacing));
}
```

Use `recipe()` to give it defaults. Each call returns a regular editable material.
No library registration is needed. See [the porcelain study](../scenes/porcelainStudy/src/scene.js).

```js
import source from './stripes.glsl?raw';
import {recipe, metal} from '../../../js/presets/index.js';

const stripes = recipe(source, {spacing: 0.25, gloss: 0.08, roughness: 0.2});
const wide = stripes({spacing: 0.5});
const narrow = stripes().with({roughness: 0.1});
const alloy = metal({specular: stripes().surface.diffuse});
```

Parameters without defaults are required at each call. Reserve `point`,
`offset`, `scale`, `pigment`, `gloss`, `roughness`, `textured` and `bump`
for the common options. Use positive spacing in this example.

For relief, give the height function the same arguments as the color function.
Name it explicitly in the optional third argument.

```js
const fluted = recipe(source, {spacing: 0.25}, {
    height: 'stripesHeight', variation: 0.15, darken: 0.1,
});
const plate = fluted({textured: true, bump: 0.002});
```

For just the RGB expression use `proceduralColor(source, {spacing: 0.25})`.
The [jasper scene](../scenes/materialFields/src/scene.js) uses this approach.
The tracer supplies [noise functions](#choosing-noise) to every scene.

### Adding a shared preset

1. Put the shader in `glsl/library/materials/stripes.glsl` and include it
   in [library.glsl](../glsl/library/library.glsl). Remove local imports
   of that shader to avoid defining it twice.
2. In [procedural.js](../js/presets/procedural.js) add
   `export const stripes = library('stripes', {spacing: 0.25, gloss: 0.08, roughness: 0.2})`.
   The optional third argument is the same as for `recipe()`.
3. Run `npm test` and `node scripts/gen.mjs --materials`. The preset index
   exports the finish.

### Calling an existing helper

If you already have a file of scene helpers, paste the function there instead.
Include the file once in the scene's `glsl` array and call it directly from any
surface expression. This also lets you use a different function signature.

```js
import helpers from './scene.glsl?raw';
import {glsl} from '../../../js/scenegen/index.js';
import {gloss} from '../../../js/presets/index.js';

// In scene({glsl: [helpers], objects: …}) use this material on a solid.
const stone = gloss({
    diffuse: glsl`myStoneColor(q, 0.035, 0.55)`,
    gloss: 0.075,
    roughness: 0.14,
});
```

## Writing a custom material

Getting Started [lesson 14](../scenes/vaseGlazes/src/scene.js) sets a diffuse color, gloss and roughness with `material()` and changes the color with `.with()`.

1. [Make the color an argument](../scenes/enamelColors/src/scene.js). JavaScript calls `enamel(color)` once per bowl as it builds the scene. Change the roughness inside that function and all three bowls change together.
2. [Compute color at each surface point](../scenes/colorGradient/src/scene.js). The shader evaluates a GLSL expression using the local position `q`. A single object can now have many colors.
3. [Write a speckled glaze](../scenes/speckledGlaze/src/scene.js). Use the distance to the nearest random point as the input to `smoothstep`. Below 0.20 the speckle is dark, above 0.24 the glaze is ivory, and between those distances the colors blend.
4. [Turn the glaze into a preset](../scenes/glazeRecipe/src/scene.js). Move the calculation into [speckle.glsl](../scenes/glazeRecipe/src/speckle.glsl). The arguments after `q` become options with defaults in `recipe()`. Set **Right frequency** to 10 to match the speckle size on the left.

For a mathematical surface, [map a scalar to color](../scenes/heightColors/src/scene.js) or [mark particular levels](../scenes/contourLines/src/scene.js). Both examples use the height of the same saddle.

## The one idea

[Color gradient](../scenes/colorGradient/src/scene.js) varies pigment along a capsule.
[Frosted crystal](../scenes/frostedCrystal/src/scene.js) varies the roughness of glass.
The [pattern examples](#reusable-patterns) apply the same idea to a mathematical surface.

A material is defined in JS, as a bundle of values for the model's fields
(`diffuse`, `roughness`, `absorb`, ...). **A value does not have to be a
constant.** It may be a short GLSL expression of the object's local point `q`:

```js
material: gloss({
    diffuse:   glsl`mix(vec3(0.38, 0.35, 0.32), vec3(0.55, 0.52, 0.47), fbm(4.0*q))`,
    gloss:     0.03,
    roughness: 0.55,
})
```

The generator writes that expression straight into the object's material
function, so it is sampled fresh at every hit:

```glsl
Material material_rock(vec3 p, inout vec3 n){
    vec3 q = p - ROCK_P;
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = mix(vec3(0.38, 0.35, 0.32), vec3(0.55, 0.52, 0.47), fbm(4.0*q));
    m.surface.roughness = 0.55;
    m.surface.gloss     = 0.03;
    return m;
}
```

With a bump pattern, the generated function also updates the shading
normal `n`. The tracer has already found the hit and determined which
side of the surface the ray came from.

`q` is the object's own local frame, so a pattern rides the object when it is
moved, rotated or scaled.

## Choosing noise

The [noise functions](../glsl/tracer/math/noise.glsl) take a 3D point.
Use local `q` to keep the grain attached to an object. Double the frequency
to halve the size of the features.

| Effect | Start with | Example |
| --- | --- | --- |
| One scale of smooth variation | `valueNoise(80.*q)` | Sand in [concrete](../glsl/library/materials/concrete.glsl) |
| Layered color | `fbm(3.*q)` | Clouds in [marble](../glsl/library/materials/marble.glsl) |
| Gentle relief | `fbm2(19.*q) - 0.5` | Dimples on the [sake set](../scenes/sakeSet/src/scene.js) |
| Folded bands | `fieldWarp(1.4*q, 0.55)` | Use the returned point to sample a pattern |
| Spots around cell centers | `1. - smoothstep(0., 0.2, worley(q, 12.))` | Pinholes |
| Lines along cell borders | `1. - smoothstep(0., 0.04, worleyEdge(q, 5.))` | [Celadon](../glsl/library/materials/celadon.glsl) cracks |

`fbm` sums four octaves with weights 1/2, 1/4, 1/8 and 1/16. Its range is
[0, 0.9375], so subtract about 0.47 to center it. `fbm2` normalizes its two
octaves to [0, 1]. A warp evaluates three full `fbm` calls. Reuse the warped
point across channels.

The underlying `fieldHash` uses `sin`. Its rounding can vary across GPUs
and between compiler constants and runtime calculations. Use it for visual
variation. If two objects must share a pattern, sample the same function
at the same runtime coordinates. Avoid relying on a particular hash value.

Both cellular functions measure distances in cell units. `worleyEdge`
returns the gap between the nearest two distances. This is a useful mask,
not a geometric distance to the border. The 27-cell search can miss a site
outside the neighborhood. Use `.crack()` for a physical split.

### Displacement bounds

Start with `fbm2Height(name, frequency)` for [displacement](scene-authoring.md#8--fields-and-displacement).
It costs two noise samples per march step and allows longer steps than
`fbmHeight`. Use the latter when the extra detail affects the silhouette.

The [height presets](../js/presets/fields.js) multiply the following
gradient bounds by the absolute frequency.

- `valueNoise` has gradient magnitude at most √3.
- `fbm2` has bound √3 × (0.5 + 0.25 × 2.03) / 0.75 < 2.33.
- `fbm` has bound √3 × 0.5 × ∑(2.03/2)ⁱ < 3.55 for i from 0 through 3.

For the first bound, view trilinear interpolation as the expected value
of a random corner. Each axis independently chooses its upper endpoint
with probability u = t²(3 − 2t). Let Δ be the difference between the
two conditional means along that axis. The three single-axis projections
are orthogonal, so ∑u(1 − u)Δ² is at most the variance of the corner
values, at most 1/4. Since (du/dt)² ≤ 12u(1 − u), the squared gradient
is at most 12/4 = 3. For each octave multiply this slope bound by the
amplitude and frequency, then add the bounds.

## What a value may read

- **`q`**, the local point.
- **Knobs**, by interpolation (`${polish}`) or by name. They are uniforms.
- **[Noise functions](#choosing-noise)** evaluated at a point.
- **A named function declared in the scene**, when the computation is more
  than one expression or is read by several values. Two forms, both existing
  scene features:
  - a `field()` for a `float` of `q` (the rock's `rockTone`, read by both its
    color and its roughness)
  - a function in the scene's `glsl:` block for anything else (a color, or
    a function of shape data such as the mosaic in `vaultCeramic`)
- **The shape's own data** (`faceData`, `partData`, `orbitTrapData`, ...). A
  value or condition that names one gets it supplied, with the object's own
  parameters filled in. See [shape-data.md](shape-data.md).

A sub-expression used by several values is written out in each. It is evaluated
once per hit, not once per march step, so the cost is small; give it a name
(above) when it is long.

## Choosing between materials

Start with a finished material and use `.where(mask, replacement)` to
replace it at selected points. The last matching mask wins. Each call
returns a new material. The original stays available for comparison.

```js
const cut = {scale: 1.62, figure: 1.2};
const wood = walnut({...cut, roughness: 0.22});
const darkFibers = glsl`(${wood.surface.diffuse}).r < 0.075`;
const inlaid = wood.where(darkFibers, metal({specular: metals.gold}));
```

Each condition is a GLSL boolean. A branch can have its own interior,
including glass or subsurface scattering. A spatially varying index of
refraction must apply to the entire region. Edits after `.where()` apply
to every branch, including the base. For a choice between several finishes
on one object, see [Colored pencils](../scenes/coloredPencils/src/scene.js).

### Stochastic mixtures

For a stochastic mixture, use a random condition. For fixed inclusions like pyrite, use a spatial threshold as in the examples below.

```js
// At each hit, choose b with probability t and a otherwise.
function mixMaterial(a, b, t){
    return a.where(glsl`randomFloat() < ${t}`, b);
}
```

Each evaluation makes a fresh choice. This works well for surface coverage.
If the two materials have different interiors, the ray can encounter a
different medium at exit than it sampled on entry.

## Reusable patterns

[Coordinate grid](../scenes/coordinateGrid/src/scene.js) draws on a saddle
using `q.xz / spacing`. To fill alternate squares, import `checker` in place
of `grid` and use `checker(uv)` for the mask.
[Height contours](../scenes/contourLines/src/scene.js)
uses only `q.y`. The last `.where()` lets the selected orange level cover
an ivory contour when they coincide.

Import [patterns](../js/presets/patterns.js) from `js/presets/index.js`.
The scene supplies a scalar or coordinate pair. It can come from the local
point, a field, or the shape's data. Masks plug into `.where()`, so a
stripe can change the whole material, including its reflectance.

```js
const uv = glsl`4.0*q.xz`;
const floorPaint = slate()
    .where(checker(uv), ivory)
    .where(grid(uv, {width: 0.03}), brass);
```

| Mask | Where it holds |
| --- | --- |
| `isoline(t, {level, width})` | Within width of level, which defaults to zero |
| `isolines(t, {width})` | Within width of any integer |
| `grid(uv, {width})` | Either coordinate is within width of an integer |
| `checker(uv)` | The sum of the two cell indices is even |

Widths are half widths in the input coordinates. In the floor example
each square is 0.25 local units across and the brass line spans 0.015.
For curved coordinates a constant width can vary in physical thickness.
[Goldman](../scenes/goldman/src/scene.js) switches between one section
and a series. The [cyclide](../scenes/cyclide/src/scene.js) uses the same
checker pattern as the [lens floor](../scenes/lenses/src/scene.js), with
curvature angles in place of planar coordinates.

For continuous color, use a ramp or a periodic palette.

```js
const stone = colorRamp(glsl`fbm(6.0*q)`, {
    from: [0.31,0.16,0.10], to: [0.52,0.47,0.40], min: 0.35, max: 0.7,
});
const ink = cosinePalette(glsl`orbitTrapData.y`);
```

`colorRamp` interpolates with smoothstep. Keep min below max, including
when using knobs. They default to 0 and 1. `cosinePalette(t, options)`
evaluates `base + amplitude*cos(2π*(frequency*t + phase))` per RGB channel.
Phase is in turns. See [Julia stack](../scenes/juliaStack/src/scene.js)
for a custom palette. Both return a color for a material slot such as
`diffuse`.

For a small, fixed set of points, declare a named distance field once.

```js
const nearest = pointCloudDistance('nearestSite', [[0,0,1], [0,1,0]]);
const speckled = slate().where(glsl`${nearest}(q) < 0.06`, brass);
```

The optional third argument `{count}` selects a prefix. An integer knob
or GLSL integer expression is clamped to 1 through the list length.
The search is linear in count. The [Vieta scene](../scenes/vietaOrbit/src/scene.js)
uses it only when shading a hit, so marching pays no search cost.

## Coloring a sphere by Newton iteration

Run `npm run dev newtonBasins` and turn off **Shade by step count**.
Each pigment marks the starting points that reached the same root of
$z^3-1$. Lower **Iterations** until dark patches appear. These are seeds
for which the shader could not identify a root.

In [the scene](../scenes/newtonBasins/src/scene.js), follow the pattern
from the local point `q` to the diffuse color of the glaze.

```js
const seed = glsl`${zoom}*q.xz/max(1.e-7, length(q) - q.y)`;
const orbit = newtonCubic(seed, limit);
const glaze = gloss({
    diffuse: glsl`basinColor(${orbit})`,
    gloss: 0.055,
    roughness: 0.27,
});
```

The first line gives stereographic coordinates on the sphere. To reuse
the pattern on a horizontal plane, replace the seed with
`` glsl`${zoom}*q.xz` ``. The same `basinColor` function works for either shape.

Restore **Iterations** to 42 and enable **Shade by step count**.
In `basinColor`, `orbit.root` selects the pigment and `orbit.steps` varies
its brightness. Try returning `pigment*brightness` to remove the stripes
while keeping the shading from slow convergence. The gloss and roughness
stay fixed throughout.

The three basin switches act separately through `keep`. Hiding a basin
opens holes through which you see the gold back face of the same sheet.

## Three polished stones

Run `npm run dev materialFields` for the [stone study](../scenes/materialFields/src/scene.js).
On the left, [jasper](../scenes/materialFields/src/jasper.glsl) is a scene's own
recipe. On the right, [malachite](../scenes/materialFields/src/malachite.glsl) is another local recipe with bands around neighboring nodules. In the middle, lapis
combines a color field with a second material.

```js
import {lapis} from '../../../js/presets/index.js';

const stone = lapis({calcite: 0.055, flecks: 1.35, roughness: 0.12});
```

[lapis.glsl](../glsl/library/materials/lapis.glsl) uses a single folded coordinate for the stone, veins and metal.
The blue changes slowly along each layer and rapidly across it. `calcite` sets the width
of broken white veins and `flecks` scales the pyrite grains concentrated near
them. Set either to zero to see the other in isolation.

The [preset](../js/presets/procedural.js) gives the pyrite a gold reflector.
To change the metal, edit the pyrite branch in `lapis()`.

## Volume fields

A ray samples absorption, glow, mean free path and scatter when it enters
a medium or starts inside it. It keeps those values through internal
reflections. A walk beginning in white clay can pass through a blue vein
without picking up blue absorption. The tracer still evaluates the finish
and refractive indices at every boundary.

A mask selects a whole material. For a coating, keep the same interior
under both finishes. The [gilded cup](../scenes/porcelainTeacup/src/scene.js)
uses an opaque gold surface over scattering porcelain.

```js
const gilding = material({surface: gold.surface, medium: porcelain.medium});
const gilded = porcelain.where(rim, gilding);
```

A spatially varying refractive index is handled separately by the
[ODE marcher](curved-light-scenegen.md).
