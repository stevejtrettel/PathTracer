# Project state & open items

State as of December 2026. The big refactors are **done**; this
file is a record of what's in place plus the genuinely open items. For how to run or
write a scene, see `readme.md`; per-system design docs live in `docs/`.

## Done (each with its authority doc)

- **Raw-WebGL2 harness.** three.js fully removed; `js/ComputeShader.js` talks directly
  to native WebGL2 (`out vec4 fragColor`, plain uniform values, `readPixel()`), math
  vendored into `js/math/` (`Vector3`, `Matrix3`). `PathTracer` adaptively batches
  samples per animation frame to maximize `spp/s`. (`docs/history/webgl-migration.md`)
- **Scene generator.** Scenes can use `src/scene.js` descriptions (`objects`, optional
  `lights` and `environment`) or handwritten `src/scene.glsl`. The generator
  can export a description as an editable GLSL scene. Rebuilt in December 2026 to well under half its
  size: a shape and a material each write their own GLSL, everything done to a shape
  is a method on it, bounds are derived for turned and scaled objects, and two shapes
  can be blended into one. (`docs/scene-authoring.md`, `docs/generator.md`; the record
  of the rebuild is `docs/history/scene-system-plan.md`)
- **Shape library.** `glsl/objects/` deleted; `glsl/shapes/` is a two-layer library —
  always-compiled vocabulary + on-demand catalogue (64 entries, including `mobiusBand`),
  per-scene `march:` constants with derived `HIT_TOLERANCE`. `dualNumbers.glsl` sits beside
  `variety.glsl` and is included only by variety scenes. (`docs/shape-library.md`)
- **Methods on shapes.** `.repeat/.mirror/.radial/.translate/.rotate/.scale`, `.round/.shell/.carve/
  .accrete/.displace`, `.intersect/.subtract/.union`, and `.modify()` for a change written
  in the scene. The order written is the order they happen. (`docs/generator.md` §4)
- **Materials defined only in JS.** GLSL holds the model (`Surface` + `Medium`
  structs, `interact/material.glsl`) and the math (noise and patterns,
  `math/noise.glsl`); every material is a JS bundle, emitted as `defaultMaterial()` +
  field assignments. Values may be expressions of the local point; `choose()` picks a
  material by a condition. Named materials in `js/presets/materials.js` (8 presets and
  a table of metal reflectances). The procedural examples live in
  `scenes/materialFields/src/materials.js`. The GLSL constructors, `presets.glsl`, thin
  film, coat lobe, and `transmitTint` were removed in December 2026.
  (`docs/material-system.md`, `docs/material-fields.md`, `docs/generator.md` §6)
- **Camera & unified controls.** Single thin-lens camera (`CAMERA_OFFSET` baked into
  settings and removed), pure `js/Camera.js` pose geometry, and unified `js/Controls.js`
  sharing one persistent orbit/zoom pivot across keyboard flying and mouse/trackpad
  controls (orbit, pan, scroll/pinch zoom, Alt-click/double-click focus via tracer
  alpha depth, Level Camera).
- **Comments and notes.** The comments in `glsl/tracer/` and in the JS harness say what
  the code does; the bug history and reasoning behind particular lines is in
  `docs/tracer-notes.md` and `docs/harness-notes.md`.
- **Marching.** Over-relaxed sphere tracing + adaptive cone epsilon only; per-scene
  constants. (`docs/marching.md`)
- **Curved-light transport.** ODE media (graded-index optics, black holes) via
  symplectic `odeMarch` + the bounded-medium contract. (`docs/curved-light-blackhole.md`)
- **Spectral dispersion.** Controlled by `dispersion > 0` (off = white rays, zero extra
  noise); refractivity-scaled `iorAt`. (`glsl/tracer/rays/spectral.glsl`)
- **Scene startup and saved views.** All scenes use one settings object.
  The camera, aspect and knob values travel with the view. The sky, marching
  parameters and generated shader switches travel with the scene.
  Vite and the command line share `scripts/scenes.mjs`.
- **Render controls.** Five tabs (Scene, Camera, Debug, Render, Export) and
  a shortcut guide. The footer keeps exposure, pause and image saving within
  reach. HD rendering locks the controls that restart the image. See
  [Controls](readme.md#controls) and [GUI design](docs/gui-design.md).
- **Debug suite.** 5 focused modes (`uDebugMode`): Lit Preview, Normals, Cost Heatmap,
  DE Quality, and Focus Peaking. (`docs/debug-suite.md`)
- **Varieties.** A shape from an equation: formulas are plain float GLSL, translated
  into code that gives value and gradient together, and every translation is run
  against its original by `gen.mjs --equations`. (`docs/varieties.md`)

## Before publishing

- Check redistribution rights for the `cubeGrid` port and provenance of
  `public/assets/office.jpg`. The original standalone reference shaders
  were removed from tracking. Earlier Git history still includes them.
  Review what history will accompany a public release.
- Review model-specific licenses in `glsl/shapes/vendor/` and include the
  appropriate credits and terms with distributed builds. The browser
  loads the full catalogue to generate a shader. Even the glassball build
  contains vendor source and the cubeGrid shape. Consider generating GLSL
  at build time to ship just the shapes a scene uses.

## To do

Things we have decided to do, or to come back to, and have not done. Add to
this list when something is set aside; take an entry out when it is finished.

- **A material preset pass (optional).** The 8 archetypes and 8 measured metals are
  solid; if curated named dielectric/subsurface presets are ever wanted again, build
  them by eye with explicit `absorb` and scale-aware parameters.
- **The name `choose()`**, a placeholder for picking a material by a condition.
- **A by-eye pass over every scene.** Owed since the scenes were converted, and
  more so now: the random numbers, hardware sRGB skies, and light aiming have changed since.

## Open / owed

- **Render verification.** `npm run render-diff` compares every scene against tracked
  references in `render-tests/baselines/` (160×120, 32 samples per pixel by default, machine-specific).
  Older references counted animation frames, so their sample counts can differ.
  They are *regression* references, not approved looks: rebake whenever a look change
  is intended (`npm run render-diff -- --bake`).
- **SSS re-tune.** The July 2026 subsurface direction-normalization fix legitimately
  changed the look of ~21 `subSurface` scenes; `meanFreePath` wants a per-scene by-eye
  re-tune (then rebake the render-diff references).
- **Deferred hero-wavelength sampling.** Designed in `docs/spectral-deferred.md`
  (draw λ lazily at the first dispersing refraction), not implemented — spectral rays
  still pay chroma variance on non-dispersing paths.
- **Operators with no method.** `opRep` (endless repeat), `opElongate`, `opTwist`,
  `opRevolution`, `opExtrusion`, `opSmoothIntersect` exist in `glsl/shapes/ops/` and
  no method on a shape uses them: kept on purpose, to be given one when wanted
  (`docs/generator.md` §4.5 says why twist is not simple). No number for the cell
  comes out of `opRep/opRepLim`, so the copies of a `.repeat()` are necessarily
  identical; that is the known gap if it is ever wanted.
- **`pi` vs `PI`** both exist (lowercase used by vendored `sdf_gallery` files) —
  unify only if touching those files anyway.

## Gotchas worth re-reading

- **Knob names are globals** in the assembled shader, so a knob named like something
  in the tracer (`scatter`, `light`, `roughness`...) collides with it. The generator
  refuses GLSL's own words and the names it uses itself, but it does not know the
  tracer's names: for those the GLSL compiler's error is what you get.
- **render-test:** `vite-plugin-glsl` caches the inlined `tracer.glsl`, so editing an
  *included* `.glsl` without touching the parent serves a stale shader —
  `rm -rf node_modules/.vite` first. Kill stray dev servers (a squatter on :5173
  makes render-test screenshot the wrong app). Spectral/small-light scenes (e.g.
  `gem`) converge far too slowly for the default budget; a speckled-but-nonblack
  frame still proves the shader compiled.
