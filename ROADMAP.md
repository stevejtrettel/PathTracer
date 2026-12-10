# Project state & open items

State as of December 2026. The big refactors are **done**; this
file is a record of what's in place plus the genuinely open items. For how to run or
write a scene, see `readme.md`; per-system design docs live in `docs/`.

## Done (each with its authority doc)

- **Raw-WebGL2 harness.** three.js fully removed; renderer in `js/ComputeShader.js`,
  math vendored into `js/math/`. (`docs/webgl-migration.md`)
- **Scene generator.** Scenes are declarative `src/scene.js` descriptions; the GLSL
  scene chunk is emitted by `js/scenegen/`, all 49 scenes generated, hand-written
  scene GLSL deleted. Byte-exact goldens in `render-tests/goldens/` gate the emitter
  (`node scripts/gen.mjs --goldens`). (`docs/scene-authoring.md`, `docs/generator.md`)
- **Shape library.** `glsl/objects/` deleted; `glsl/shapes/` is a two-layer library —
  always-compiled vocabulary + on-demand catalogue (63 entries), per-scene `march:`
  constants with derived `AT_THRESH`. (`docs/shape-library.md`)
- **Modifier chains.** Stacking wrappers `mirror/radial/repLim/round/shell/clip/
  subtract/carve/accrete/displace` + the authored `modifier()` escape hatch.
  (`docs/shape-modifiers.md` §10.5 as-built, `docs/authored-modifiers.md`)
- **Materials defined only in JS.** GLSL holds the model (`Surface` + `Medium`
  structs, `interact/material.glsl`) and the math (noise and patterns,
  `math/noise.glsl`); every material is a JS bundle, emitted as `defaultMaterial()` +
  field assignments. Values may be expressions of the local point; `choose()` picks a
  material by a condition. Named materials in `js/presets/materials.js`, varying
  looks in `js/presets/materialFields.js` (`scenes/materialFields` shows them). The
  GLSL constructors, `presets.glsl`, thin film and the coat lobe were removed in
  December 2026. (`docs/material-system.md`, `docs/material-fields.md`,
  `docs/generator.md` §5)
- **Comments and notes.** The comments in `glsl/tracer/` and in the JS harness say what
  the code does; the bug history and reasoning behind particular lines is in
  `docs/tracer-notes.md` and `docs/harness-notes.md`.
- **Marching.** Over-relaxed sphere tracing + adaptive cone epsilon only; per-scene
  constants. (`docs/marching.md`)
- **Curved-light transport.** ODE media (graded-index optics, black holes) via
  symplectic `odeMarch` + the bounded-medium contract. (`docs/curved-light-blackhole.md`)
- **Spectral dispersion.** `spectral` master switch, refractivity-scaled `iorAt`;
  off = byte-identical tracer. (`glsl/tracer/rays/spectral.glsl`)
- **Custom tabbed GUI.** Six tabs (Scene/Camera/Render/Export/Debug/Help), knob system
  (declared via `knob()` in `scene.js`), colorPicker + xyPad widgets, Save-to-Scene.
  (`docs/gui-design.md`)
- **Debug suite.** 9 debug lenses (`uDebugMode`), bound shells, focus peaking,
  step-count heatmap. (`docs/debug-suite.md`)
- **Equation transpiler.** Parse/verify/emit for variety formulas, gated behind
  `gen.mjs --equations`, byte-exact fixtures. (`docs/equation-transpiler.md`)

## To do

Things we have decided to do, or to come back to, and have not done. Add to
this list when something is set aside; take an entry out when it is finished.

- **Overhaul the camera controls, completely.** The goal: keep the keyboard
  exactly as it is, and give the mouse a design that lasts. This needs thought
  and a decision before any code. What is known (December 2026):
  - *The keys are the owner's and do not change.* Arrows move, `'` and `/` go
    up and down, W/A/S/D turn, Q/E roll: the same since 2020, and the same in
    the PathTracerGLSL repository. The way of working is to fly and frame by
    eye, or to rotate around something and carry on flying.
  - *The open question is what a mouse drag turns around.* It has changed three
    times: the origin, then the point at the focus distance, then the origin
    again. Neither works: most saved cameras do not look at the origin, and
    the focus distance is only meaningful when focus has been set.
  - *An idea, not yet tried:* the tracer finds the distance to the first hit
    for every pixel and has an unused fourth output number. Carrying the
    distance out there would let a drag turn around the point under the cursor.
  - *The usual choices* are orbit (swing around a point), looking around in
    place (which W/A/S/D already do), a second drag to slide sideways, and a
    wheel that moves a fraction of the distance per notch. Today only a
    trackpad pinch zooms; a scroll wheel does nothing.
  - *The camera has no home in the code.* It lives inside `KeyControls.js`, and
    the mouse, the panel's Reset and the settings writer all reach in.
  - *Related:* a saved camera is a position and nine decimals. The two other
    tracers save a position and a target. Fifteen saved cameras are rolled by
    1° to 4° by accident (turning after tilting does that), and two are rolled
    on purpose. PathTracerGLSL has a key to level the camera.
- **Light aiming, again.** It is one step after roulette now
  (`interact/aimLights.glsl`). The owner means to return to it.
- **A material preset pass: build good ones.** The archetypes (`matte` to
  `glow`) and the eight metals, which hold measured colours, are sound. Every
  other named look (`terracotta`, `rubber`, `liquid`, `honey`, `diamond`,
  `jade`, `porcelain`, `wax`, `milk`, `marble`) was added in one go in July
  2026, no scene calls one (only the snow-cap field uses `porcelain`), and
  none has been judged by eye. To settle then:
  - *Which looks are worth a name.* A look should hold something that would
    otherwise be looked up or tuned. Several are an archetype with two or
    three numbers filled in.
  - *How a look takes its colour.* Some take `tint` and supply a hidden depth
    for `absorbFor(tint, depth)`: 0.3 for jade, 3.0 for milk. The leading
    idea is that a look takes `absorb`, the model's own field, as `glass` and
    `subsurface` do, and the scene sets it as it pleases. The original tracer
    set the coefficient directly.
  - *Scale.* A look with an interior fixes lengths (a depth, an `mfp`), so it
    is tuned for one size of object. For a scattering look the colour seen
    also depends on `mfp`, not on `absorb` alone.
  - *The looks do not check their arguments;* the archetypes do.
- **The generator** (`js/scenegen/`). It works and its output reads well, but
  the code itself is dense and over-explained. Set aside for a pass of its own.
- **Bounds on rotated and scaled objects.** They must be written by hand, in
  the unrotated frame (a July 2026 decision, `docs/generator.md`). A bound in
  the object's own frame would let a tilted object keep its fitted bound.
- **The name `choose()`**, a placeholder for picking a material by a condition.
- **Thin lens as the default camera.** Intended (`docs/camera-plan.md` §6);
  Sphere Focus is the default for now.
- **A by-eye pass over every scene.** Owed since the scenes were converted, and
  more so now: the random numbers and light aiming have changed since.

## Open / owed

- **Render verification.** `npm run render-diff` (Sep 2026) compares every scene
  against tracked references in `render-tests/baselines/` (160×120, 32 frames,
  machine-specific — see the script header). They are *regression* references, not
  approved looks: rebake whenever a look change is intended.
- **SSS re-tune.** The July 2026 subsurface direction-normalization fix legitimately
  changed the look of ~21 `subSurface` scenes; `meanFreePath` wants a per-scene by-eye
  re-tune (then rebake the render-diff references).
- **Variety builder, remaining phases.** Per `docs/variety-builder.md`: migrate the
  legacy variety bucket (~14 scenes), the float-source catalogue end state,
  `--catalogue` listing varieties, integrate the equation transpiler into the
  `variety()` base, and the owner's by-eye pass on the pilot.
- **Deferred hero-wavelength sampling.** Fully designed in `docs/spectral-deferred.md`
  (draw λ lazily at the first dispersing refraction), not implemented — spectral rays
  still pay chroma variance on non-dispersing paths.
- **By-eye pass over the generated scenes.** The scenegen conversion was verified by
  golden bytes, not by looking at renders; a variety/quality pass over the gallery is
  still owed.
- **Legacy demos.** `gen-pages.mjs` has `DEMO_KINDS = []`; the curated demo library
  under `legacy/` is not yet ported to the region system.
- **ComputeShader ABI shim.** `js/ComputeShader.js` keeps the three.js-era interface
  (`material.uniforms[name].value`, `gl_FragColor` rewriting); all callers are owned
  code, so it could be collapsed someday.
- **Unwrapped ops.** `opRep` (infinite repeat), `opElongate`, `opTwist`,
  `opRevolution`, `opExtrusion`, `opSmoothUnion`, `opSmoothIntersect` exist in
  `glsl/shapes/ops/` with no scenegen wrapper — deliberate library surface, wrap on
  demand. No per-cell ID comes out of `opRep/opRepLim`, so repeated copies are
  necessarily identical; that plus a smooth-union between two catalogue shapes are
  the known expressiveness gaps if they're ever wanted.
- **`pi` vs `PI`** both exist (lowercase used by vendored `sdf_gallery` files) —
  unify only if touching those files anyway.
- **`CAMERA_OFFSET`** (`glsl/tracer/rays/camera.glsl`) is the camera's original
  starting position, `(-2, 0, 6)`, still added to every saved position. It can
  be removed without reframing anything: add it into each saved position and
  delete it from the shader and from `PathTracer.js`. Best done with the
  controls overhaul.

## Gotchas worth re-reading

- **Knob names are globals** in the assembled shader — avoid collisions with engine
  symbols (`scatter`, `light`, `roughness`...). `checkReserved` throws at declaration
  time for the known engine names.
- **render-test:** `vite-plugin-glsl` caches the inlined `tracer.glsl`, so editing an
  *included* `.glsl` without touching the parent serves a stale shader —
  `rm -rf node_modules/.vite` first. Kill stray dev servers (a squatter on :5173
  makes render-test screenshot the wrong app). Spectral/small-light scenes (e.g.
  `gem`) converge far too slowly for the default budget; a speckled-but-nonblack
  frame still proves the shader compiled.
