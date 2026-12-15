# scenegen: the scene generator

A generated scene is written as JS (`scenes/<name>/src/scene.js`) and turned into GLSL
when the page loads in development or when Vite builds a standalone scene.
Run `npm run gen -- glassball --export myGlass` to
save an editable copy. Scenes written directly in `src/scene.glsl` skip this step.

- **How to write a scene:** [docs/scene-authoring.md](../../docs/scene-authoring.md)
- **How this code works, and why:** [docs/generator.md](../../docs/generator.md)
- **What a scene is to the tracer:** [docs/scene-system.md](../../docs/scene-system.md)

```
scene.js  --(solid, surface, lib.*, knob, glsl, ...)-->  a description
description  --emit()-->  GLSL, knobs, target, sky, march
createScene(scene, settings) applies saved values and builds the shaders
```

| file | job |
|---|---|
| `index.js` | no code: what a scene file imports |
| `check.js` | catching a mistake in a scene file |
| `readGLSL.js` | reads function signatures and masks comments without changing source offsets |
| `glsl.js` | a value as GLSL text, and the `` glsl`...` `` tag |
| `declare.js` | `knob()` and `field()` |
| `catalogue.js` | reading the shape files in `glsl/library/shapes/` |
| `shapes.js` | subject distance fields and the methods that change them |
| `trace.js` | traced lamps and backdrops with direct normals |
| `profiles.js` | 2D profiles, revolution and extrusion |
| `variety.js` | a shape from an equation |
| `equations.js` | an equation as GLSL that gives its value and gradient |
| `materials.js` | materials and their GLSL assignments |
| `honeycomb.js` | builds a shape and its bound from a hyperbolic reflection chamber |
| `transforms.js` | shared rotations, placement and `group()` instances |
| `scene.js` | builds the description with `solid()`, `surface()` and `scene()` |
| `emit.js` | writes the scene’s GLSL |

Everything with a name (`matte`, `glass`, `room`, `sphereLight`) is in
[`js/presets/`](../presets/), which imports from here and is never imported
by it.

```
npm run gen <scene>              print a scene's GLSL
npm run gen -- --catalogue       every shape and formula the library offers
npm run gen -- --materials       the fields a material can set
npm run gen -- --checks          the generator's own tests
npm run gen -- --equations       every formula's translation against its original
```
