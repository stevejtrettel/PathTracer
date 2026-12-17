# Writing gallery scenes

A reader should be able to open **View source**, find the feature in the picture,
and lift it into a new scene. Getting Started explains construction. Materials
and Shapes show what a feature looks like. Several specimens can illustrate
one idea.

## A scene someone can copy

```js
import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {metal, metals, studio} from '../../../js/presets/index.js';

const polish = knob('roughness', {
    label: 'Roughness',
    min: 0.02,
    max: 0.6,
    value: 0.15,
});

const copper = metal({specular: metals.copper, roughness: polish});

export default scene({
    objects: [
        solid('ring', {
            at: [0, 1, 0],
            shape: lib.torus({ringRadius: 0.72, tubeRadius: 0.28}),
            material: copper,
        }),
    ],
    environment: studio(),
});
```

- Put imports first, then controls, shared shapes and materials, small local
  functions and the final scene. Keep a single-use expression near its use.
- Give each control a stable settings key and a short label. Group controls
  in the order someone will try them. Show units when they matter.
- Use `at` for a simple position. For a sequence of moves, write the
  methods in order, such as `.rotateY(30).translate([2, 0, 0])`. Turn a
  cutter on the shape and turn the finished piece on the solid.
- Use [groups](scene-authoring.md#groups-and-copies) when several parts
  travel together. Place the group's origin where it pivots or meets the
  floor. Reuse a group to make another copy, as in
  [the two lamps](../scenes/groupStudy/src/scene.js).
- Use one property per line for a knob or solid. Keep short vectors and
  simple preset calls together. Break long chains at the dots. Use four
  spaces, single quotes, compact braces and a soft limit of 94 columns.
- Choose names from the picture. In a comparison use names such as
  `thin` and `thick`. A comment should explain a relationship worth noticing,
  such as why the two samples share an offset.
- Make the default comparison work before the first interaction. Hold the
  camera, lights and geometry fixed when comparing finishes. Show a clear
  reference when varying a parameter. Check the slider endpoints.
- Choose a [lighting preset](scene-authoring.md#12--presets) such as
  `environment: studio()`. Keep all sculpted geometry in `objects`.
  Show the underlying `trace.*` entries when the backdrop or lights are
  the subject, as in [Build a studio](../scenes/buildStudio/src/scene.js).
- Put room lights and fills in `lights`. Keep a glowing bulb or filament with
  its lamp in `objects` and use `light({emit})` for its surface. Reserve
  [aiming at a bulb](scene-authoring.md#advanced--aiming-at-the-bulb)
  for an explicit sampling example. Represent each emitter once.
- Keep scene-specific helpers beside the entry. When several views share a
  construction, put the common JS and GLSL together under `scenes/shared/<family>/`.
  A scene owns its settings and never imports from another scene folder.
  **View source** follows static imports in the scenes tree, including shared
  helpers. For example, compare [the jade view](../scenes/kleinianJade/src/scene.js)
  with [its shared construction](../scenes/shared/kleinian/print.js).
- In the card text, name what to look at and suggest one change. Leave
  construction steps to Getting Started.

## Combining materials

Start with an object whose construction explains the material choices.
On [colored pencils](../scenes/coloredPencils/src/scene.js), distance from
the pencil axis determines where the sharpener exposes wood and pigment.
On a [porcelain cup](../scenes/porcelainTeacup/src/scene.js), the glaze
covers a translucent body and a height test puts gold around the lip.

```js
const glaze = celadon({cells: 3.6, roughness: 0.12});
const porcelain = glaze.with({transmit: 0.8, ior: 1.4, meanFreePath: 0.045});
const gold = metal({specular: metals.gold, roughness: 0.13});
const gilding = material({surface: gold.surface, medium: porcelain.medium});
const gilded = porcelain.where(glsl`q.y > 1.025`, gilding);
```

- A chain keeps previous specimens available. In [Glass finishes](../scenes/glassFinishes/src/scene.js),
  `clear.with({tint, depth})` gives the tinted block, and
  `tinted.with({roughness: frost})` gives the third. See [editing a material](scene-authoring.md#editing-a-material).
- Build a new finish with `material({diffuse, gloss, roughness})` or start
  from a preset. Set transmission and scattering with `.with()` to
  keep its color, polish and bump. Apply `.where()` last to leave the gold
  rim untouched. The last matching condition wins.
- `surface.diffuse` colors diffuse **and transmitted** events. Set `tint` and
  `depth` only when you also want distance-dependent absorption. [Honey agate](../scenes/honeyAgate/src/scene.js)
  deliberately reuses the pattern at the boundary for both. The ray carries
  the resulting absorption during its flight. The tracer does not sample
  new mineral bands along that flight.
- [Frosted crystal](../scenes/frostedCrystal/src/scene.js) borrows a pattern
  solely for roughness. The knot in [Light and glow](../scenes/emissionStudy/src/scene.js)
  sets `glow` on glass for emission per unit distance. `light({emit})` emits
  at the surface.

### Pattern studies in the Archive

Start with the complete finish. When a scene also needs a piece of that
finish, share one set of pattern controls. In [Gilded walnut](../scenes/gildedWalnut/src/scene.js)
both bowls use `walnut({...cut, roughness: 0.22})`. The inlay follows the
dark fibers in `patterns.walnut(cut).color`.

Reach for
[patterns](material-fields.md#patterns-and-finishes) when the picture
depends on borrowing one part. Name the pattern once when several parts
share a cut, as in [one grain, three finishes](../scenes/walnutLayers/src/scene.js).
In [Reflected grain](../scenes/reflectedGrain/src/scene.js) the grain affects
only the blur in the reflection.

```js
const wood = patterns.walnut({scale: 1.8, figure});
const finish = gloss({
    diffuse: [0.045, 0.05, 0.06],
    gloss: 0.15,
    roughness: wood.roughness(polish),
});
```
