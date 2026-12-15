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
`npm run dev materialTrefoils`. Both [studies](../scenes/materialStudy.js)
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

### Patterns and finishes

Each of the twelve finishes has a matching pattern. Use the finish directly
on a solid. Use the pattern to supply one or more values to another material.

For a combination, start with the complete finish. In
[Honey agate](../scenes/honeyAgate/src/scene.js), a single cut keeps the
polished face and the tint at entry aligned. The agate preset supplies the
surface. The scene adds scattering and absorption.

```js
import {agate, patterns} from '../../../js/presets/index.js';

const cut = {bands: 11, scale: 1.35};
const honey = agate({...cut, roughness: 0.075})
    .subsurface({transmit: 0.62, meanFreePath: 0.22, ior: 1.48})
    .absorption({tint: patterns.agate(cut).color, depth: 0.82});
```

The tracer samples the tint at the [boundary](#volume-fields).
For a new finish built from individual channels, use a pattern directly.

```js
import {patterns, walnut, glass, metal} from '../../../js/presets/index.js';

const timber = walnut();
const tinted = glass({tint: patterns.walnut()});

const wood = patterns.walnut({scale: 1.6, figure: 0.9});
const brushed = metal({roughness: wood.roughness(0.08)});
const embossed = metal({bump: {pattern: wood.height, depth: 0.002}});
```

The pattern itself is its RGB expression. Write `wood.color` when using
several channels together. Give the pattern the coordinates, tint and
recipe controls such as `figure` or `bands`. Give the material the optical
settings and bump depth. All channels share the cut. Only the channels
you use contribute calls and controls to the generated scene.

| Channel | Available on | Meaning |
|---|---|---|
| `.color` | All twelve | Linear RGB pigment, including any tint multiplier |
| `.height` | Walnut, maple, granite, slate, agate, lapis | Signed relief for bump mapping. Positive values recede at positive depth. |
| `.grain` | The same six | Smooth mask from 0 to 1, strongest in the recesses |
| `.roughness(base)` | The same six | The textured finish's variation added to a base roughness, capped at 1. Omit the base to use the preset default. |
| `.texturedColor` | Walnut and maple | Pigment with the pores darkened as in the bumped wood preset |
| `.pyrite` | Lapis | Boolean mask for the metallic flecks, usable in `.where()` |

[One grain, three finishes](../scenes/walnutLayers/src/scene.js)
holds pigment fixed while adding roughness variation and then relief.

### Inside a preset

Follow lapis through the three layers.

1. [GLSL](../glsl/library/materials/lapis.glsl) computes the folded rock,
   calcite veins and positions of pyrite grains.
2. The [pattern](../js/presets/materialPatterns.js) binds the coordinates and
   controls once, exposing color, height, grain, roughness and the pyrite mask.
3. The [finished material](../js/presets/procedural.js) combines the polished
   blue stone and gold reflector with `blue.where(stone.pyrite, pyrite)`. To change the metal, edit
   `lapis()`. To move the flecks, edit `lapisPyrite()`.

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

All eight evaluate `color((point - offset) / scale, …) * tint` in linear RGB.
The default `point` is the local hit `q`. Use world coordinates `p` for a continuous pattern across separate objects.
The trunk runs along x in each wood. For end grain on an xy face use ``point: glsl`q.zyx` ``.
A larger positive `scale` enlarges every feature together.
Use a three-component `offset` to choose a cut and `tint` to multiply the color.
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
Follow the second component of `graniteMinerals`. It darkens the mica in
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
    material: granite({scale: 1.4, grains: 10, mica: 0.31, bump: 0.003}),
});
```

The material samples the height at the hit and two nearby points to tilt
the shading normal. This leaves the intersections, silhouette and shadow
boundary alone. Omit `bump` or use a literal `0` to skip the height calculation
entirely. A depth knob turned down to zero keeps the roughness variation
so you can study it separately.

| Preset | What drives the relief and roughness |
|---|---|
| [Granite](../glsl/library/materials/granite.glsl) | Mica pits and variations in the host rock |
| [Slate](../glsl/library/materials/slate.glsl) | The sheets that set the color, with a continuous ledge between beds |
| [Lapis](../glsl/library/materials/lapis.glsl) | Softer calcite seams that taper with vein width. Pyrite keeps its metallic finish. |
| [Agate](../glsl/library/materials/agate.glsl) | Optional shallow relief following bands that fade into the core. Use `agate()` for a polished slice. |

To add a textured preset, give its height function the same arguments
as its color function and share the mineral calculation between them.
In the [pattern library](../js/presets/materialPatterns.js), supply
`{height: 'graniteHeight', base: 0.24, variation: 0.23}`. The pattern passes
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
    material: walnut({scale: 1.27, figure: 0.56, roughness: 0.24, bump: 0.0018}),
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
For custom metallic finishes, `proceduralMetal(source, options)` uses the same
controls as `procedural` and applies the RGB field to reflections.

### Scattering comparison

The [fluted bowls](../scenes/satinPorcelain/src/scene.js) demonstrate how to
use the same roughness expression with `gloss()` and `subsurface()`.
The scene defines both finishes locally.

### Make a scene's own recipe

Copy [marble.glsl](../glsl/library/materials/marble.glsl) beside your scene as
`myStone.glsl`. Rename `marbleColor` to `myStoneColor` because every scene already
has `marbleColor`. Rename any copied helpers too. Try changing the final ink color to a deep red.

```js
import source from './myStone.glsl?raw';
import {procedural} from '../../../js/presets/index.js';
import {knob} from '../../../js/scenegen/index.js';

const width = knob('seamWidth', {min: 0.005, max: 0.14, step: 0.001, value: 0.035});
const myStone = procedural(source, {width, folding: 0.55, roughness: 0.14});
```

Give the file one RGB function of a `vec3` point followed by named
`float` or `vec3` arguments. Each argument becomes a required JS option.
The six common options above are reserved.
The tracer already supplies [the noise functions](../glsl/tracer/math/noise.glsl).
For a working example see [jasper.glsl](../scenes/materialFields/src/jasper.glsl)
and its [scene](../scenes/materialFields/src/scene.js).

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

## The one idea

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

## What a value may read

- **`q`**, the local point.
- **Knobs**, by interpolation (`${polish}`) or by name. They are uniforms.
- **The math library** in `glsl/tracer/math/noise.glsl`, which holds
  only pure functions of a point:
  - noise: `fbm`, `fbm2`, `valueNoise`, `worley`, `worleyEdge`, `fieldWarp`
- **A named function declared in the scene**, when the computation is more
  than one expression or is read by several values. Two forms, both existing
  scene features:
  - a `field()` for a `float` of `q` (the rock's `rockTone`, read by both its
    colour and its roughness)
  - a function in the scene's `glsl:` block for anything else (a colour, or
    a function of shape data such as the mosaic in `chamber`)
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
const grain = patterns.walnut(cut);
const darkFibers = glsl`(${grain.color}).r < 0.075`;
const inlaid = wood.where(darkFibers, metal({specular: metals.gold}));
```

Each condition is a GLSL boolean. A branch can have its own interior,
including glass or subsurface scattering. A spatially varying index of
refraction must apply to the entire region. Edits after `.where()` apply
to every branch, including the base. For a generated list of alternatives,
see [Twelve trefoils](../scenes/materialPortrait/src/scene.js).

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

For continuous colour, use a ramp or a periodic palette.

```js
const stone = colorRamp(glsl`fbm(6.0*q)`, {
    from: [0.31,0.16,0.10], to: [0.52,0.47,0.40], min: 0.35, max: 0.7,
});
const ink = cosinePalette(glsl`orbitTrapData.y`);
```

`colorRamp` interpolates with smoothstep. Keep min below max, including
when using knobs. They default to 0 and 1. `cosinePalette(t, options)`
evaluates `base + amplitude*cos(2π*(frequency*t + phase))` per RGB channel.
Phase is in turns. See [Kleinian Seahorse](../scenes/kleinianSeahorse/src/scene.js)
for a custom palette. Both return a colour for a material slot such as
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
Use the same mask with another metal to change only the flecks.

```js
import {patterns, gloss, metal, metals} from '../../../js/presets/index.js';

const rock = patterns.lapis({calcite: 0.055, flecks: 1.35});
const silver = metal({specular: metals.silver, roughness: 0.12});
const blue = gloss({diffuse: rock.color, roughness: 0.12});
const inlaid = blue.where(rock.pyrite, silver);
```

## Volume fields

A surface expression can vary with the hit point. A varying `absorb` also
affects the color of a scattering solid, but the tracer samples it at
the boundary. [mediumWalk](../glsl/tracer/trace/mediumWalk.glsl) carries
that medium until the next surface. A walk beginning in white clay can
pass through a blue vein without picking up blue absorption. At the next
boundary the tracer samples the material again, including for an internal
reflection. This applies to `meanFreePath` and `scatter` too.

A spatially varying refractive index is handled separately by the
[ODE marcher](curved-light-scenegen.md).
