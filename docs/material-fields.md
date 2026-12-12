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

A condition may be random. `mixMaterial(a, b, t)` is `choose` with the condition
`randomFloat() < t`: the hit is material `b` with probability `t`, else `a`.
The probability *is* the coverage fraction, so the blend is energy-correct with
no weights, and accumulation converges the edge smoothly. With `t` a pattern
mask this gives rust eating a metal, dust settling on anything, flecks of real
gold in lapis.

## The library of looks

`js/presets/materialFields.js` holds named varying looks, each a preset
returning a bundle or a choice:

| preset | what it is |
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

`scenes/materialFields` shows every one on a sphere, and is their test: nothing
else in the gallery uses them.

## Adding one

- **A new pattern** (math): a function in `glsl/tracer/math/noise.glsl`, beside the others.
- **A new look**: a preset in `materialFields.js` over the archetypes in
  `materials.js`. Nothing in GLSL and nothing in the generator.

## Volume fields

Everything above is sampled once, at a hit. Data consumed *along* a ray is a
different problem, and exactly one such field exists: a refractive index that
varies with position, which the ODE marcher integrates
([curved-light-scenegen.md](curved-light-scenegen.md)). An interior's other
values (`absorb`, `meanFreePath`, `scatter`) may be written as expressions of `q`, but the
tracer reads them once, where the ray enters, and holds them for the whole
segment or walk. They vary over the *surface* of the object, not through its
depth.
