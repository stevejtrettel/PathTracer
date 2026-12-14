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
- **Shape library.** Every scene gets the shared functions in `glsl/library/library.glsl`.
  The generator translates each selected equation using the dual number and
  curvature helpers in `glsl/library/math/`. See `docs/shape-library.md`.
- **Methods on shapes.** `.repeat/.mirror/.radial/.translate/.rotate/.scale`, `.round/.shell/.carve/
  .hammer/.flute/.weather/.crack/.engrave/.displace`, `.intersect/.subtract/.union`, and `.modify()` for a change written
  in the scene. The order written is the order they happen. (`docs/generator.md` §4)
- **Materials defined only in JS.** GLSL holds the model (`Surface` + `Medium`
  structs, `interact/material.glsl`) and the math (noise and patterns,
  `math/noise.glsl`); every material is a JS bundle, emitted as `defaultMaterial()` +
  field assignments. Values may be expressions of the local point; `choose()` picks a
  material by a condition. Named materials in `js/presets/materials.js` (8 presets and
  a table of metal reflectances). The procedural examples live in
  `glsl/library/materials/`. The GLSL constructors, `presets.glsl`, thin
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
- **Render controls.** Scene, Camera, Views and Render share a footer.
  Locking at the current resolution keeps the accumulated samples. Larger
  renders fit the window and save at full resolution. See [Controls](readme.md#controls).
- **Views and denoising.** Optical Preview runs during navigation. Visible
  Albedo and Visible Normals share through-optics samples. Manual WebGPU
  denoising pauses the render for a matched comparison. Resume returns to
  the raw image. See [Denoising](readme.md#compare-a-render-with-its-denoised-image).
- **Varieties.** A shape from an equation: formulas are plain float GLSL, translated
  into code that gives value and gradient together, and every translation is run
  against its original by `gen.mjs --equations`. (`docs/varieties.md`)

## Before publishing

- Check the provenance of
  `public/assets/office.jpg`. The original standalone reference shaders
  were removed from tracking. Earlier Git history still includes them.
  Review what history will accompany a public release.
- Review source credits for the full shared library before distribution.
  Every standalone build includes all shared models.

## To do

Things we have decided to do, or to come back to, and have not done. Add to
this list when something is set aside; take an entry out when it is finished.

- **Clean up Git history after the renderer work lands.** Old copies of
  `node_modules/` and `render-tests/baselines/` account for roughly 52 MiB
  in main's history as of December 2026. Both paths are already ignored.
  Preserve local reference images and unfinished work. Back up the repository,
  review affected branches and tags, then try removing just those two paths
  with `git filter-repo` in a separate clone. Verify the current tree is
  identical and measure the savings. Coordinate any remote rewrite and the
  transition for existing clones and worktrees before publishing it.
- **Render menu usability.** Revisit the flow from framing to locking a
  render, comparing a denoised result and saving. Keep the existing samples
  when the resolution stays the same.
- **A material preset pass (optional).** The 8 archetypes and 8 measured metals are
  solid; if curated named dielectric/subsurface presets are ever wanted again, build
  them by eye with explicit `absorb` and scale-aware parameters.
- **The name `choose()`**, a placeholder for picking a material by a condition.
- **A by-eye pass over every scene.** Owed since the scenes were converted, and
  more so now: the random numbers, hardware sRGB skies, and light aiming have changed since.

## Open / owed

- **SSS re-tune.** The July 2026 subsurface direction-normalization fix legitimately
  changed the look of ~21 `subSurface` scenes; `meanFreePath` wants a per-scene by-eye
  re-tune.
- **Deferred hero-wavelength sampling.** Designed in `docs/spectral-deferred.md`
  (draw λ lazily at the first dispersing refraction), not implemented — spectral rays
  still pay chroma variance on non-dispersing paths.
- **Operators with no method.** `opRep` (endless repeat), `opElongate`, `opTwist`,
  `opRevolution`, `opExtrusion`, `opSmoothIntersect` exist in `glsl/library/shapes/ops/` and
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
