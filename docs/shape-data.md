# Shape data outputs: geometry-produced data for material coloring

A shape can expose **data outputs** — named functions of the local point, beyond
its distance — and a material colors by reading them. The generator supplies each
one to the material function with the object's own parameters filled in, exactly
the way it supplies `q`. The palette that maps the data to a colour stays authored (it
is art); only the *channel* is mechanised.

This is not a new *kind* of thing — the room already did it ad-hoc (`roomFace`
picks the wall, the material switches on it). This formalises that pattern and
kills its one rough edge (the material re-passing the shape's parameters).

## The one rule

**A data output is a shape function named `<stem><Name>Data(vec3 q, …params)`;
a material that reads `<name>Data` is given it.**

- The **`Data` suffix** marks it — self-identifying, so the catalogue
  auto-detects it (no annotation), and a private helper never becomes one by
  accident.
- **params ⊆ the Distance parameters** (checked, like `<stem>Bound`), so the
  generator can fill the object's own numbers into the call — the data can never
  drift from the geometry.
- The injected variable name is the suffix with the stem stripped, first letter
  lowered: `kleinianSpiralOrbitTrapData → orbitTrapData`, `roomFaceData → faceData`.

## What the author writes

Shape file (`glsl/library/shapes/`):
```glsl
float <stem>Distance(vec3 p, int iterations, …){ … }         // required, as always
//                                                            no annotation needed:
vec4  <stem>OrbitTrapData(vec3 q, int iterations){ … }        // the Data suffix IS the marker
```

Scene material — a value names it, and maps it however it likes. The palette
is a small function in the scene; the material's value calls it:
```js
glsl: [glsl`
    vec3 trapColor(vec3 trap){
        float t = clamp(0.5 + 0.5*trap.y, 0.0, 1.0);
        return 0.5 + 0.5*cos(6.2831*(t + vec3(0.0, 0.33, 0.67)));
    }
`],
...
material: gloss({diffuse: glsl`trapColor(orbitTrapData)`, gloss: 0.15, roughness: 0.1}),
```

Generated:
```glsl
Material material_klein(vec3 p, inout Vector n){
    vec3 q = p - KLEIN_P;
    vec3 orbitTrapData = kleinianOrbitTrapData(q, kleinR, kleinI, detail, vec3(0.9, 0.8, 0.0), …);  // supplied
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = trapColor(orbitTrapData);
    m.surface.roughness = 0.1;
    m.surface.gloss     = 0.15;
    return m;
}
```

It is supplied only when the material's text names it, the same way `q` is.

**Under a method.** A shape keeps its data through the methods that move the
point or change the distance. After `.repeat()`, `.mirror()` or `.radial()`
the data is asked at the moved point, so each copy answers for itself. A
`.union()` has none: with two shapes there is no single one to ask. A shape
with several regions offers none either.

## The `int` / region-id variant is the same channel

The hyperbolic honeycombs tag a point with which chamber it landed in. That is a
`regionData` output (`int <stem>RegionData(vec3 q, …)`). Two ways to use an id,
one mechanism for every id-based material:
```js
//one material, the id picks a VALUE (hyperbolicHoneycomb)
material: gloss({diffuse: glsl`honeycombColor(regionData, floorData)`, gloss: 0.2, roughness: 0.15}),

//the id picks the MATERIAL (the room)
material: choose(
    [glsl`faceData == ROOM_CEILING`, light({...})],
    [glsl`faceData == ROOM_FLOOR`,   matte({...})],
    matte({...}),
),
```

## The room is the model case

`glsl/library/shapes/environments/room.glsl` has `roomFaceData`, and the `room()`
preset's material reads `faceData` to pick a wall. Before this existed the
room's material called a function of the shape by hand and passed the room's
size to it a second time, which is the one thing that could drift.

## The data output family (why this earns a mechanism)

Not a fractal one-off — the space is broad and leans toward the variety bucket:

| output | shapes |
|---|---|
| `orbitTrapData` (vec4/vec3/float) | Kleinian / Apollonian fractals |
| `regionData` (int) | hyperbolic honeycombs, tilings, the room (`faceData`) |
| `cellData` (which cell) | `cubeGrid`; a `.repeat()` grid has none yet |
| `uvData` (surface coordinates) | textured surfaces — the **variety** scenes |
| `curvatureData` (Gaussian/mean) | mathematical surfaces — the **variety** scenes |
| `aoData` / interior depth | crevice shading, subsurface depth |

## Consistency (it composes patterns we already trust)

| this design | the pattern it mirrors |
|---|---|
| supply `…Data` when the body reads it | `q`, supplied the same way |
| fill the object's numbers into the call | `indexField_<name>(p − LENS_P)` (curved media) |
| catalogue parses the fn, params ⊆ Distance | `<stem>Bound` parsing |
| palette authored, data supplied | a material value calling a scene function or a `field()` |

## What is NOT touched

**Only the generator is involved** — the shape file is read for `…Data`
names, and the material function is given what it reads. **No change to the
tracer.** (The Kleinian `maxDist`/`EPSILON` override is a separate,
spiral-only question, deferred.) The ad-hoc path still works too: a material may
always call a shape function directly; the channel just adds param-baking and the
clean injected name.

## As built

December 2026. `…Data` names are read in a material's values and in the
conditions of a `choose`, which is how every scene uses them. The orbit-trap
fractals and the hyperbolic honeycombs colour this way.
