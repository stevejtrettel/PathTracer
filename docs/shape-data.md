# Using shape data in a material

A material can use information the shape already knows how to compute.
For example, the [room](../glsl/library/shapes/trace/room.glsl) can tell
which wall a ray hit. The [studio preset](../js/presets/studio.js) uses
that answer to choose a finish.

```js
material: matte({diffuse: wallColor})
    .where(glsl`faceData == ROOM_RIGHT`, matte({diffuse: coolColor}))
    .where(glsl`faceData == ROOM_LEFT`, matte({diffuse: warmColor}))
    .where(glsl`faceData == ROOM_FLOOR`, matte({diffuse: floorColor})),
```

The room defines `int roomFaceData(vec3 p, vec3 halfSize)`. When the
generator sees `faceData` in the material, it supplies the point in room
coordinates and the same half-size used for the intersection. Changing
the room size in one place keeps the walls and their colors together.

Here is the start of the function from `npm run gen -- rock`.

```glsl
Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(10.0, 6.0, 10.0));
    if(faceData == ROOM_FLOOR){
        Material m = defaultMaterial();  //matte
        m.surface.diffuse = ptKnob_floorColor;
        return m;
    }
    // ...
```

## Defining a data function

Put the function beside the shape's `Distance` or `Trace` function.
Start its name with the shape name and end it with `Data`. The first
argument is a local point. The remaining arguments can be any subset of
the shape's parameters, with the same names and types.

The generator drops the shape name and lowercases the first remaining
letter. If two names match, the longest wins. For example,
`soddyLimitCavityData` supplies `cavityData` to `soddyLimit` alone,
even though `soddy` lives in the same file. The generator calls the helper
only when the material or a predicate such as `.where()` reads its result.

| Shape function | Material variable | What it gives you |
|---|---|---|
| [roomFaceData](../glsl/library/shapes/trace/room.glsl) | `int faceData` | The nearest wall |
| [descartesPackingData](../glsl/library/shapes/sdf/fractals/descartes.glsl) | `PackingCircle packingData` | Projected disk, bend, gap, slot and generation |
| [soddyBallData](../glsl/library/shapes/sdf/fractals/soddy.glsl) | `SoddyBall ballData` | Signed gap, radius and slot of a sphere |
| [kleinianOrbitTrapData](../glsl/library/shapes/sdf/fractals/kleinian.glsl) | `vec3 orbitTrapData` | Orbit measurements for coloring the fractal |
| [honeycombPartData](../glsl/library/shapes/sdf/tilings/honeycomb.glsl) | `int partData` | The nearest honeycomb feature |
| [juliaStackParameterData](../glsl/library/shapes/sdf/fractals/dynamics.glsl) | `vec2 parameterData` | The Julia parameter at this slice |

For example, the [Kleinian scene](../scenes/kleinian/src/scene.js) uses
one component of the orbit trap to pick a color from a palette.

```js
material: gloss({
    diffuse: cosinePalette(glsl`clamp(0.5 + 0.5*orbitTrapData.y, 0.0, 1.0)`),
    gloss: 0.15,
    roughness: 0.01,
}),
```

## Which point does the shape see?

The material's `q` is the point in the object's coordinate system.
After `.repeat()`, `.mirror()` or `.radial()`, the data function sees the
point transformed into the local coordinates of the copy. Each copy
can therefore identify its own features.

A union has two source shapes, so it has no single set of data functions.
Shapes with several regions also omit these variables. A material can
always call a GLSL helper directly.
