# PathTracer

A GPU path tracer for photorealistic mathematical rendering, written from scratch in GLSL,
with a small raw-WebGL2 JavaScript harness and optional WebGPU denoising. Images are produced by Monte Carlo
integration over light paths, accumulated frame-by-frame in a full-screen shader.

## Running

```
npm install
npm run dev                     # serve everything; / is a gallery of all scenes
npm run dev <scene-name>        # same, but open that scene  (e.g. npm run dev sphere)
npm run build <scene-name>      # build one scene into dist/<scene-name>/
```

For denoising, run `npm run setup:oidn` once. This installs the four model files
and their Apache license in `public/assets/oidn/`, using a pinned upstream
revision and SHA-256 checksums. The models are optional downloaded assets;
`npm ci` alone does not install them. Run setup before building a deployment
that should offer denoising. WebGPU is required for denoising.

Each scene is its own Vite page (`scenes/<name>/index.html`); the root `index.html`
is a gallery linking to them all. Both are generated — after adding or removing a
scene folder, run `node scripts/gen-pages.mjs` to regenerate them.

## Finishing prints

**Export → Denoise & Save Print** pauses at the current sample count and waits
for the selected Denoise model. It downloads a 16-bit sRGB PNG, an untouched
raw float32 HDR master (`_raw.pfm`), a denoised float32 master (`.pfm`), and a
JSON record of the camera, uniforms, sample count, exposure, guides and model
revision. PFM stores linear RGB, without exposure or tone mapping; open or
convert it with an image tool that supports Portable FloatMap. **Save Image**
still saves the displayed 8-bit canvas. **Save Raw HDR (PFM)** saves only the
raw linear accumulation.
If your browser asks, allow multiple downloads to receive the entire print
package and the individual HD tiles.

The print PNG uses the existing ACES curve followed by exact sRGB encoding.
The interactive display and 8-bit export retain their historical approximate
2.2 gamma, so deep shadows can look slightly different. The HDR masters allow
later tone mapping and color conversion without baking those choices in.

**HD Render** has its own Denoise HD toggle (on by default) and PNG format.
It renders overlapping windows in final-image coordinates, denoises before
cropping each tile, and stitches at the selected bit depth. Raw HDR tiles are
saved before denoising, so a network failure does not discard the rendered
tile. Stop Render cancels pending work and prevents late finished downloads.
If stitching exceeds its 512 MB uncompressed budget or fails, individual
print tiles remain available for external assembly.

All HD tiles use one denoiser input scale, estimated from the full-frame
preview at Start (or 1 if no samples exist). This is a normalization estimate,
not a change to output exposure. For a reproducible tile rerender, enter the
original JSON's **Input Scale** in Export → Advanced, along with the same
dimensions, tile size, sample count, scene settings and Denoise model.

Auto Denoise pauses once at its sample target. If Auto Save is due at that same
sample count, it waits and saves the print package rather than the raw canvas.
Otherwise Auto Save retains its ordinary 8-bit screenshot behavior. A restart
or guide change invalidates pending finishing requests.

Standard is the starting model. Clean and Large expect clean guides; finite
guide sampling can remain noisy at defocused edges and fine fractals. Compare
with Raw before approving detail: first-surface guides do not describe all
transmitted or scattered structure. Denoising never changes the accumulator.

Validation tools:

```
npm run test:export             # PNG/PFM precision, stitching, windows, failure contract (also CI)
npm run test:denoise            # actual WebGPU: UI, failures/retry, device loss, auto-save, HD
node scripts/denoise-compare.mjs --size 800x600 --spp 256,1024 --ref 8192 cocktail kleinianLimit
```

The GPU tests use an isolated Chrome profile and intercept downloads. Set
`CHROME_BIN` when Chrome is not at its standard macOS path. Quality comparisons
are written under `audit/denoise-quality/`; the reference uses an independent
random seed, not a continuation of the noisy input. Inspect the saved raw,
denoised, reference and guide images at the intended print scale. A lower
whole-image RMS error alone does not establish that small details survived.

The GPU adapter is intentionally pinned to `oidn-web` 0.4.0. Its callback
driver loses asynchronous errors; `js/denoise/executeTiles.js` instead uses
the public native executor and owns the awaited tile loop, aligned pooling
grid, zero padding and HDR transfer. Only one tile is uploaded at a time.
Run the GPU suite before upgrading that dependency. Network scratch is
budgeted against device limits, and allocation failure retries smaller tiles.
The estimate is not a hard cap on browser/driver memory; HD also caps render
tiles to keep full-image buffers bounded.

`npm run render-diff` renders every scene small (160×120, 32 frames) and compares it
with the reference images in `render-tests/baselines/`: each scene comes back
`identical`, `rounding`, or `CHANGED` (with a side-by-side in `render-tests/diff/`).
The tracer is deterministic, so a change that shouldn't alter anything must come back
identical. References are machine-specific; rebake deliberately with
`npm run render-diff -- --bake` after looking. (`node scripts/render-test.mjs <scene>...`
still takes a single full-window screenshot.)

`npm run render-diff -- --energy` is the white-sky energy test (`render-tests/energy/`):
objects that absorb nothing, under a sky of brightness exactly 1, where every pixel
must average to exactly 1 — any darker is light the tracer lost, any brighter is light
it made up. It has an exact answer, so it needs no references and means the same on
any machine. (Open one case in the browser with `npm run dev` at
`/render-tests/energy/?case=glass`.)

**CI** (`.github/workflows/ci.yml`) runs on every push to `main`: the goldens, the
equation fixtures and the generator checks, the energy test, and `render-diff --smoke --software`, which compiles and renders
every scene for two frames in headless Chrome on SwiftShader (the runner has no GPU)
and fails on a shader error, a JS error or a blank canvas. It compares no pixels —
the references only mean something on the machine that baked them. Run the same
smoke test locally with `npm run render-diff -- --smoke --software` (about 2 min).

## Architecture

Three full-screen fragment shaders run in sequence each frame (driven by `js/PathTracer.js`,
each wrapped in a `ComputeShader` with ping-pong float render targets):

1. **trace** (`glsl/tracer/`) — traces one full light path per pixel and returns a color sample.
2. **accumulate** (`glsl/accumulate/`) — running average of samples across frames
   (the Monte Carlo integration). Resets whenever the camera or a parameter changes.
3. **display** (`glsl/display/`) — tone mapping (ACES) + gamma, drawn to the canvas.

GLSL files are imported into JS as strings by `vite-plugin-glsl`, which also resolves the
`#include` directives inside them.

### The trace shader

Assembled by `js/shaderData/buildTraceShader.js` as a concatenation of three chunks:

```
glsl/tracer/setupShader.glsl      (engine: math, random, camera, materials, shape vocabulary)
  + the scene chunk, GENERATED from the scene's src/scene.js description
glsl/tracer/traceShader.glsl      (engine: scene assembly, bounce loop, main())
```

The middle chunk is emitted by the scene generator (`js/scenegen/`) from a declarative
JavaScript description — no scene GLSL is hand-written anymore. `npm run gen <scene>`
prints the emitted chunk; the byte-exact copies in `render-tests/goldens/` are the
emitter's regression gate (`node scripts/gen.mjs --goldens`). The goldens only cover
inputs some scene uses, so `node scripts/gen.mjs --checks` runs the edge cases in
`render-tests/scenegen/checks.mjs` too: inputs the generator must refuse with a clear
error, or emit correctly.

The engine sections live in numbered folders reflecting concatenation order:
`1Setup` (uniforms, math, dual-number variety DE, RNG, sky), `2Space` (Vector/Frame
structs, geodesic flow, camera, physics), `3Materials` (Material struct, Path struct,
scattering), `5Scene` (glue that calls the scene's functions), `6Trace` (raymarch/raytrace,
bounce loop, subsurface scattering). The scene chunk is inserted between 3 and 5, so it may
use anything defined in 1–3 plus the shape library.

### The shape library (`glsl/shapes/`)

Two layers. The **vocabulary** (`glsl/shapes/_vocabulary.glsl` — primitives, the `op*`
fold/blend/carve toolbox, curve machinery) is always compiled. The **catalogue** —
everything else under `glsl/shapes/` (fractals, models, tilings, vendor SDFs, varieties)
— is auto-discovered and included only when a scene's description names it via `lib.*`.
Each catalogue file is a local-coordinates `float sdf(vec3 p, ...)` plus a header
describing its parameters; `docs/shape-library.md` is the authority.

## Writing a scene

A scene is a folder `scenes/<name>/` containing a boilerplate `main.js` (a five-line
stub calling `emit`) plus two files under `src/`:

**`src/scene.js`** — the scene itself: a declarative description built from
`js/scenegen` (`scene()`, `object()`, `lib.*` shapes, modifier combinators like
`repLim`/`mirror`/`carve`/`clip`/`subtract`) and `js/presets` (named materials,
`room()`, `sphereLight()`, studio setups). Tunable controls are declared inline with
`knob()` — each knob generates a GLSL uniform, a labeled GUI slider, and a line in
saved settings. Authored GLSL escape hatches (`` glsl`...` `` fragments, `material()`,
`modifier()`) cover anything the schema doesn't. The complete guide is
`docs/scene-authoring.md`; the generator's design is `docs/generator.md`.

**`src/settings.js`** — saved *values* only: `uiParams` (aperture, focalLength,
exposure, fov, ...), `location` (`{position, facing}` camera pose), `params` (current
knob values), and optionally `sky` — `{type:'image', src}` (a `.jpg`, or an HDR
`.hdr` such as `/assets/monkstown_castle_2k.hdr`; default `/assets/office.jpg`),
`{type:'solid', color}`, or `{type:'gradient', top, bottom}` — and
`previewWhileMoving: true` to trace at quarter resolution while the camera moves
(off by default). Knob *declarations* live in `scene.js`; settings only overrides
their values.

In dev mode the UI's **Save to Scene** button writes the current camera/parameters
straight back into the scene's `settings.js`; **Download Settings** downloads the
same file, and **Copy Pose** puts just the camera pose on the clipboard.

The easiest start: copy `scenes/glassball/` wholesale (one glass sphere in a room,
26 lines), rename it, and run `node scripts/gen-pages.mjs` to give it a page and a
gallery entry.

## Controls

- Keyboard flying: arrow keys translate; `'`/`/` move up/down; WASD + QE rotate.
  Speeds are per second, so heavy scenes fly as fast as light ones. Hold Shift for a
  speed boost; the fly Speed slider lives on the Camera tab. Optionally the view
  traces at quarter resolution while the camera moves (Render tab: Fast Preview
  While Moving — off unless the scene's settings set `previewWhileMoving: true`).
- Mouse orbit (toggle on the Camera tab): drag to orbit the origin, pinch/scroll to zoom.
- Keys: **H** shows/hides the panel, **X** saves the image, **P** pauses/resumes.
- Knobs: double-click a knob's name to reset it to the scene's value; click a
  slider's value to type one.
- UI panel tabs: **Camera** (Lens — Pinhole, Sphere Focus, Thin Lens or
  Orthographic, see `docs/camera-plan.md` and `scenes/lenses` — plus aperture,
  focus distance, fov, exposure (live: it doesn't restart the render), the
  focus-peaking aid, speed, orbit, Copy Pose / Save to Scene / Download
  Settings), **Render** (preview scale, aspect, Aim at
  Lights, samples, Pause, Stop At N spp, Reset), **Export** (Save Image, Auto Save,
  and tiled HD rendering with a Stop button and a time-left estimate for output
  larger than the screen). The canvas re-fits when the window is resized.
  HD tiles download as they finish, named `hd_<spp>spp_<N>x<N>_r<row>c<col>` (row
  counted from the top, column from the left); when the whole grid is done the
  stitched image downloads too, as `hd_<spp>spp_<W>x<H>.png` (if the browser can
  hold a canvas that big — about 16k px a side).
- An on-screen error box reports GLSL compile errors, and scene errors (a
  description the generator rejects), in-page during development.

## Notes

- Every ray origin is offset by the legacy constant `CAMERA_OFFSET` in
  `glsl/tracer/2Space/camera.glsl`; saved scene settings were authored with it baked in.
- Environment textures live in `public/assets/`.
