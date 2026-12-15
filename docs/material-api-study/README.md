# Can a finished material be edited like a shape?

**Design study · 14 December 2026 · Implemented 15 December 2026**

Yes. Start with a finished material, change a few properties, and get a new material back. Keep the original available for reuse. The renderer can keep its existing surface and medium records. People writing ordinary scenes can work with one value.

```js
const stone = marble({scale: 1.6});
const polished = stone.with({gloss: 0.17, roughness: 0.065});
const shade = polished.subsurface({meanFreePath: 0.095});
```

**Current API.** [Create a material](../scene-authoring.md#creating-a-material) with `material({...})`, or start from a preset. The constructor and `.with({...})` accept the same [properties](../scene-authoring.md#material-properties). Each physical property also has a setter. The [grouped modifiers](../scene-authoring.md#grouped-modifiers) handle common combinations. See the [migration examples](../scene-authoring.md#updating-an-older-scene) for the removal of `finish` and the move to `.where()`.

The original [prototype](prototype.js) is retained for comparison. In the current implementation, edits reach every branch of a conditional, including lapis. Gloss 1 still reflects all incoming light. Grouped subsurface edits turn previously disabled transmission or scattering back on unless explicitly given zero on this call.

## The decision that changes the picture

![Opaque marble, the proposed default and the gallery lamp](comparison.jpg)

The bulb is on in every image. Each render uses the [same lamp](../../scenes/alabasterLight/src/scene.js), geometry, camera, lighting, polish and vein pattern. I rendered five variants at 768 × 384 with 128 samples per pixel and the project denoiser.

| Change to the shade | What happened |
| --- | --- |
| Start with polished marble | Light from the room reveals the veins. The bulb stays hidden. |
| Add only `meanFreePath: 0.095` | The saved PNG matched the first one byte for byte. The marble still transmits no light. |
| Give that marble a scattering interior | The bulb lights the shade. The veins remain crisp. This is the proposed `.subsurface()` default. |
| Use the pattern only for absorption | The right lamp has softer veins. Darker parts of the pattern absorb light faster. |
| Use the same pattern for both | The shade darkens and the veins grow heavier. Reusing the pattern twice has a visible cost. |

**Archive comparison.** The [paired lamps](../../scenes/alabasterLight/src/scene.js) use one polished subsurface material and one marble pattern. The left shade is equivalent to applying `.subsurface()` to polished marble. The right shade keeps the original lamp’s absorption settings.

```js
const surface = stone.diffuse(veins);
const interior = stone.absorption({tint: veins, depth});
```

Find the hairline veins between the dark bands. Lower **Right tint depth** to make the same tint take effect over a shorter distance. Change **Bulb power** to compare both shades with the bulbs off.

The [surface shader](../../glsl/tracer/interact/scatter.glsl) multiplies **both** diffuse and transmitted light by the diffuse color. The [interior calculation](../../glsl/tracer/interact/updatePath.glsl) applies absorption over distance. The tracer evaluates a patterned absorption coefficient at entry and carries it through the flight. It does not march through a field of changing vein colors. Automatically copying the surface color into absorption would apply color twice.

## Original design proposal

| Request | Proposed spelling | Promise |
| --- | --- | --- |
| Sharpen a reflection | `stone.roughness(0.04)` | Same operation as `stone.with({roughness: 0.04})`. |
| Adjust several properties | `stone.with({gloss: 0.2, roughness: 0.05})` | Change exactly those properties, including explicit zeroes. The last edit wins. |
| Make it translucent | `stone.subsurface({meanFreePath: 0.1})` | Supply the related optical settings together. Keep the existing color, polish and bump. |
| Add a gold rim | `porcelain.where(rim, gold)` | Keep the current selection rule. The last matching condition wins. |

Start with `.with()`, `.roughness()`, `.gloss()` and `.subsurface()`. Keep `.where()` as it is. All simple setters should use the same implementation as `.with()`. A method for every field would add little at first. Gloss controls the amount reflected, roughness controls the blur. A single “shininess” property would hide that distinction.

**A literal edit never activates a second property.** Changing `meanFreePath` alone grants no transmission. Changing `glow` alone cannot reveal the inside of an opaque object. Conversely, a grouped operation has documented defaults. The prototype fills missing values for `transmit` (1), `ior` (1.4), `meanFreePath` (0.1) and `scatter` (1) from today's subsurface preset. Explicit options win over existing values, which win over defaults. Adding scattering to an existing glass therefore preserves its refractive index and absorption. Explicit zeroes can disable the effect.

**Presets can keep their special controls.** A marble vein width, a wood grain scale and a ceramic crackle amount are inputs to different pattern functions. They have already been evaluated into shader expressions when a material is returned. Keep these on the constructor. A later roughness edit replaces the whole roughness expression, including grain variation. Use the constructor to adjust the base roughness while preserving that variation.

## Three real scenes

### A row of copper spheres

```js
const copper = metal({specular: metals.copper});
const smooth = copper.roughness(0.02);
const adjustable = copper.roughness(polish);
const brushed = copper.roughness(0.6);
```

The [roughness study](../../scenes/roughness/src/scene.js) benefits from reuse. For a single sphere, `metal({specular: metals.copper, roughness: 0.02})` stays short and clear. Either style can coexist.

### A cup with a gold rim

```js
const glaze = celadon({cells: 3.6, roughness: 0.12});
const porcelain = glaze.subsurface({transmit: transmission, meanFreePath: 0.045});
const gilded = porcelain.where(rim, gold);
```

The three values correspond to the three [cups](../../scenes/porcelainTeacup/src/scene.js). Each line preserves the previous version. Gold stays opaque because it is selected after the porcelain is made translucent.

### A sharpened pencil

```js
const finish = lacquer.roughness(polish)
    .where(exposed, wood)
    .where(core, pigment);
```

Only the paint changes. Moving `.roughness(polish)` to the end would polish all three materials. The same rule matters in 79 scenes with conditional materials, including presets with hidden choices. [Colored pencils](../../scenes/coloredPencils/src/scene.js) already has a good one-line lacquer constructor. There is no reason to rewrite it unless the author wants to reuse the paint.

## Complete inventory

Defaults come from the [live GLSL structs](../../glsl/tracer/interact/material.glsl). Counts are distinct JavaScript scene descriptions with at least one explicit assignment on a subject, including preset defaults, grouped objects, regions, sheets and conditional branches. Counts overlap. They exclude traced lights, backgrounds and ambient fog. They measure coverage, not how often authors type each key.

| Property | Renderer field | Default | Scenes | Meaning |
| --- | --- | --- | ---: | --- |
| `diffuse` | surface.diffuse | white | 204 | RGB multiplier on diffuse and transmitted paths |
| `specular` | surface.specular | white | 118 | RGB reflection tint |
| `emit` | surface.emit | black | 10 | Light emitted at a surface hit |
| `roughness` | surface.roughness | 0 | 214 | Blur of reflection and refraction |
| `gloss` | surface.gloss | 0 | 198 | Reflection floor before the Fresnel contribution |
| `transmit` | surface.transmit | 0 | 73 | Fraction of remaining light that crosses |
| `ior` | medium.ior | 1 | 73 | Refractive index, compared with the neighboring medium |
| `absorb` | medium.absorb | zero RGB | 66 | Absorption coefficient per unit distance |
| `glow` | medium.emit | black | 2 | Light emitted per unit distance |
| `meanFreePath` | medium.meanFreePath | 0 | 22 | Average distance between scattering events, zero disables the walk |
| `scatter` | medium.scatter | 1 | 22 | How much a scattering event changes direction |
| `bump` | generator input | none | 8 | Perturb the shading normal using a height pattern and depth |

Two fields are called `emit` internally. In `material({...})`, use `emit` at the surface and `glow` for the interior. The standalone interior preset still takes `glow({emit})`. The record stores bump data in `bumpMap` so `.bump()` can be a method.

`material({tint, depth})`, `.with({tint, depth})` and `.absorption({tint, depth})` all compute `absorb`. Only the resulting coefficient is stored, so supply a new pair to change the depth. Pattern constructors use `tint` for a different job, multiplying their RGB output.

## Questions raised by the original prototype

- **Lapis and other choices.** [Lapis](../../js/presets/procedural.js) already selects between blue stone and metallic pyrite. A general property edit can apply to all branches. Giving every branch an interior would be surprising, and a fully reflective metal lets no light through. The prototype rejects grouped subsurface edits on choices and on constant gloss 1. The public implementation instead gives all editable branches the same operations and leaves gloss alone. A knob or expression can still reach gloss 1 at runtime.
- **Renderer constraints.** A sheet has no inside. Traced lights and environments only take surface materials. A spatially varying refractive index applies to a whole region and currently cannot combine with scattering. Preserve the existing checks. Never fill every medium field with a default eagerly, since even an explicit default counts as an interior.
- **Handwritten shader bodies.** A function that can return from arbitrary GLSL has no writable field map. The prototype rejects edits through those branches. Existing handwritten scenes keep working through their own path.
- **Data and validation.** The prototype returns fresh records, keeps methods non-enumerable and shares unchanged values, including live knobs. It does not deep-freeze arrays. Object spread drops methods. The experiment checks routes and types, with no new comprehensive range validation. A release should cover invalid patches, saved controls, repeated edits, integer knobs and any policy on resetting individual fields.
- **Keep the machinery private.** Patterns stay available for special effects like the lamp. The tracer still needs different rules at a boundary and during travel. A user can edit a cup without learning either implementation detail.

## What was actually tested

Run `node docs/material-api-study/check.mjs` from the project root. The [check](check.mjs) now tests the public implementation. It compares an empty edit on every structured material with the original, then compares seven alternative scene descriptions using an in-memory Vite transform. It writes no scene or renderer files. The seven source substitutions target this checkout and fail explicitly if their source snippets change.

- With methods present and scenes unchanged, all 245 JavaScript scenes produced byte-identical scene GLSL and matching serialized controls, target, sky and march settings. Two handwritten GLSL scenes were outside the test.
- Seven alternative descriptions produced byte-identical GLSL for roughness, colored pencils, glass finishes, light and glow, the alabaster lamp, the teacup and honey agate.
- All 12 procedural finishes accepted roughness edits. For the 11 single finishes, `.subsurface()` and an explicit flat material gave identical shaders after removing name comments. Lapis uses two branches and is excluded from the single-finish comparison.
- Checks cover the 11 field routes, bump, unchanged originals, control removal on replacement, branch order, preserving glass absorption and index, zeroes, both emissions and nine expected failures.

Shader equality is a compatibility check. Only the lamp variants were rendered for this study. The tests establish feasibility. They cannot determine which names first-time authors will understand.

**Initial chain implementation.** Before and after the public API change, all 245 JavaScript scenes produced the same output apart from a generated name comment in the migrated porcelain cup. Explicit absorption remains an independent choice.

**Flat constructor and scene migration.** Comparing all 245 JavaScript scenes before and after the migration showed changes only to generated material-name comments in `celadonLight`, `honeyAgate` and `jadeBangles`. The [scene API checks](../../render-tests/scenegen/checks.mjs) compare flat and nested materials, including surface emission, interior glow and bump.
