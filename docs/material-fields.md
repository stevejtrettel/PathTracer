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
Material material_rock(vec3 p, inout Vector n){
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
  - patterns, each a mask in [0,1]: `veins`, `rings`, `patches`, `speckle`,
    `drainage`, `damascusBands`
- **A named function declared in the scene**, when the computation is more
  than one expression or is read by several values. Two forms, both existing
  scene features:
  - a `field()` for a `float` of `q` (the rock's `rockTone`, read by both its
    colour and its roughness)
  - a function in the scene's `glsl:` block for anything else (a colour, or
    something that takes the shape's data: `cubeGrid`'s `barPalette`)
- **The shape's own data** (`faceData`, `cellData`, `orbitTrapData`, ...). A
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

A condition may be random. The materialFields example defines a local
helper for flecks of gold in stone and patches of rust on metal.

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

## Examples

The [materialFields scene](../scenes/materialFields/src/scene.js) shows each
[recipe](../scenes/materialFields/src/materials.js) on the same sphere.

| recipe | what it is |
|---|---|
| `marbleField({freq, polish})` | ivory stone, rough slate veins |
| `woodField({tone})` | ring-darkened grain |
| `graniteField()` | mottled greys with dark flecks |
| `lapisField()` | blue stone flecked with gold |
| `agateField()` | banded translucent stone (varies the interior's `absorb`) |
| `damascusField()` | forge-folded bands of two steels |
| `rustField({metal, weathering})` | a rust crust over any metal |
| `patinaField({metal, weathering})` | verdigris over copper or bronze |
| `lavaField({heat})` | dark crust, molten light in the cracks (varies `emit`) |
| `smudgeField({ior})` | glass with smudges (varies only `roughness`) |
| `dustField({base, amount})` | dust on upward faces of any base |
| `snowCapField({base, amount})` | porcelain snow on top of any base |
| `lichenField({base})` | two crusts at different scales |
| `planetField({radius})` | ocean, continents, polar ice |

To try a new look, write a function beside your scene using the material
presets and the patterns in `glsl/tracer/math/noise.glsl`.

## Volume fields

Everything above is sampled once, at a hit. Data consumed *along* a ray is a
different problem, and exactly one such field exists: a refractive index that
varies with position, which the ODE marcher integrates
([curved-light-scenegen.md](curved-light-scenegen.md)). An interior's other
values (`absorb`, `meanFreePath`, `scatter`) may be written as expressions of `q`, but the
tracer reads them once, where the ray enters, and holds them for the whole
segment or walk. They vary over the *surface* of the object, not through its
depth.
