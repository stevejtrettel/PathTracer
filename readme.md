# PathTracer

A GPU path tracer for photorealistic mathematical rendering, written from scratch in GLSL,
with a dependency-free raw-WebGL2 JavaScript harness. Images are produced by Monte Carlo
integration over light paths, accumulated frame-by-frame in a full-screen shader.

## Where things are

- `scenes/` — the 49 live scenes. Each is a short JavaScript description.
- `docs/scene-authoring.md` — how to write one. Start here.
- `ROADMAP.md` — what is built, with the design doc for each system, and what is
  still open. Most files in `docs/` are design records for one system; each says
  at its top whether it was built.
- `legacy/` — scenes from before the scene generator that have not been ported.
  They do not compile and no script builds them.

## Running

```
npm install
npm run dev                     # serve everything; / is a gallery of all scenes
npm run dev <scene-name>        # same, but open that scene  (e.g. npm run dev glassball)
npm run build <scene-name>      # build one scene into dist/<scene-name>/
```

Each scene is its own Vite page (`scenes/<name>/index.html`); the root `index.html`
is a gallery linking to them all. Both are generated — after adding or removing a
scene folder, run `node scripts/gen-pages.mjs` to regenerate them.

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

`glsl/tracer/tracer.glsl` is the whole shader, top to bottom: a list of `#include`s in
the order they are joined. Two of its lines are filled in by
`js/shaderData/buildTraceShader.js` when the shader is built:

```
#pragma generated     the marching numbers a scene may set, and a uniform for every knob
#pragma scene         the scene chunk, GENERATED from the scene's src/scene.js description
```

The middle chunk is emitted by the scene generator (`js/scenegen/`) from a declarative
JavaScript description — no scene GLSL is hand-written anymore. `npm run gen <scene>`
prints the emitted chunk; the byte-exact copies in `render-tests/goldens/` are the
emitter's regression gate (`node scripts/gen.mjs --goldens`). The goldens only cover
inputs some scene uses, so `node scripts/gen.mjs --checks` runs the edge cases in
`render-tests/scenegen/checks.mjs` too: inputs the generator must refuse with a clear
error, or emit correctly.

The tracer's files are in four folders, joined in this order: `math/` (math, random
numbers, noise, dual numbers), `rays/` (the Vector and Frame structs, reflection and
refraction, the camera, wavelengths), `interact/` (the material structs, the path, the
sky, what happens at a surface, roulette), and `trace/` (reading off a hit, raymarch and
raytrace, the bounce loop, subsurface scattering, curved light, the debug views). The
scene chunk goes in before `trace/`, so it may use anything in the first three plus the
shape library.

### The shape library (`glsl/shapes/`)

Two layers. The **vocabulary** (`glsl/shapes/_vocabulary.glsl` — primitives, the `op*`
fold/blend/carve toolbox, curve machinery) is always compiled. The **catalogue** —
everything else under `glsl/shapes/` (fractals, models, tilings, vendor SDFs, varieties)
— is auto-discovered and included only when a scene's description names it via `lib.*`.
Each catalogue file is plain math in local coordinates, named by convention:
`<stem>Distance(vec3 p, ...)`, with an optional `<stem>Trace` and `<stem>Bound`, and
the file named after the stem. The catalogue is parsed from those signatures, so
adding a shape is writing one `.glsl` file; `docs/shape-library.md` is the authority.

## Writing a scene

A scene is a folder `scenes/<name>/` containing a boilerplate `main.js` (a five-line
stub calling `emit`) plus two files under `src/`:

**`src/scene.js`** — the scene itself: a declarative description built from
`js/scenegen` (`scene()`, `object()`, `lib.*` shapes, modifier combinators like
`repLim`/`mirror`/`carve`/`clip`/`subtract`) and `js/presets` (named materials,
`room()`, `sphereLight()`, studio setups). Tunable controls are declared inline with
`knob()` — each knob generates a GLSL uniform, a labeled GUI slider, and a line in
saved settings. Authored GLSL covers anything the schema doesn't: a `` glsl`...` ``
fragment is accepted in any slot (a group's sdf, a bound, a material body), and
`modifier()` wraps one as a shape modifier. The complete guide is
`docs/scene-authoring.md`; the generator's design is `docs/generator.md`.

**`src/settings.js`** — saved *values* only: `uiParams` (aperture, focalLength,
exposure, fov, ...), `location` (`{position, facing}` camera pose), `values` (the scene's knobs,
`{name: value}`), and optionally `sky` — `{type:'image', src}` (a `.jpg`, or an HDR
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
  `glsl/tracer/rays/camera.glsl`; saved scene settings were authored with it baked in.
- Environment textures live in `public/assets/`.
