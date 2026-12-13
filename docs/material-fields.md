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

To compare the twelve opaque finishes, run `npm run dev materialPlates` or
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

### Wood and ceramics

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

That is the whole mechanism. Nothing builds a material in GLSL: the generated
function only ever sets the struct's own fields.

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

When different parts of a surface are different *materials*, not one material
with varying values, use `choose`:

```js
material: choose(
    [glsl`faceData == ROOM_CEILING`, light({emit: glsl`${roomLight}*vec3(1.0)`})],
    [glsl`faceData == ROOM_FLOOR`,   matte({diffuse: floorColor})],
    matte({diffuse: wallColor}),              //the last one: none of the above
)
```

Each condition is a GLSL bool expression; the first that holds picks its
material. It is emitted as a plain `if` chain, each branch one ordinary block of
assignments. A branch may itself be a `choose`, or a body written by hand,
and may have an interior (glass, subsurface): the tracer reads an object's
interior from this same function, so both follow the same conditions. A
branch may not bend light: an `ior` that is an expression is refused there,
since where light bends is decided for a whole region.

To share properties across branches, pass the same values to the presets
before calling `choose()`.

### Stochastic mixtures

For a stochastic mixture, use a random condition. For fixed inclusions like pyrite, use a spatial threshold as in the examples below.

```js
// At each hit, choose b with probability t and a otherwise.
function mixMaterial(a, b, t){
    return choose([glsl`randomFloat() < ${t}`, b], a);
}
```

Each evaluation makes a fresh choice. This works well for surface coverage.
If the two materials have different interiors, the ray can encounter a
different medium at exit than it sampled on entry.

## Reusable patterns

Import [patterns](../js/presets/patterns.js) from `js/presets/index.js`.
The scene supplies a scalar or coordinate pair. It can come from the local
point, a field, or the shape's data. Masks plug into `choose()`, so a
stripe can change the whole material, including its reflectance.

```js
const uv = glsl`4.0*q.xz`;
const floorPaint = choose(
    [grid(uv, {width: 0.03}), brass],
    [checker(uv), ivory],
    slate,
);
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
const speckled = choose([glsl`${nearest}(q) < 0.06`, brass], slate);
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

To copy this material, use `lapisColor(q, 0.055)` for the blue stone and
`lapisPyrite(q, 1.35)` as a condition in `choose()`. The
[preset](../js/presets/procedural.js) gives the pyrite a gold reflector as a
visual approximation. Both branches share the same cut, scale and polish.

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
