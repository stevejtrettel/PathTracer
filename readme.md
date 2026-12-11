# PathTracer

A GPU path tracer for photorealistic mathematical rendering, written from scratch in GLSL,
with a dependency-free raw-WebGL2 JavaScript harness. Images are produced by Monte Carlo
integration over light paths, accumulated frame-by-frame in a full-screen shader.

## Where things are

- `scenes/` — the 49 live scenes. Each is a short JavaScript description.
- `docs/scene-authoring.md` — how to write one. Start here.
- `ROADMAP.md` — what is built, with the doc for each system, and what is
  still open. The files in `docs/` say how each system works now; the plans
  they were built from are kept in `docs/history/`.
- `legacy/` — scenes from before the scene generator that have not been ported.
  They do not compile and no script builds them.

## Running

```
npm install
npm run dev                     # serve everything; / is a gallery of all scenes
npm run dev <scene-name>        # same, but open that scene  (e.g. npm run dev glassball)
npm run build <scene-name>      # build one scene into dist/<scene-name>/
```

Each scene is served at `/scenes/<name>/` and the root `/` is a live gallery
linking to them all — adding or removing a folder under `scenes/` updates it
automatically.

`npm run render-diff` renders every scene small (160×120, 32 frames) and compares it
with the reference images in `render-tests/baselines/`: each scene comes back
`identical`, `rounding`, or `CHANGED` (with a side-by-side in `render-tests/diff/`).
The tracer is deterministic, so a change that shouldn't alter anything must come back
identical. References are machine-specific; rebake deliberately with
`npm run render-diff -- --bake` after looking.

`npm run render-diff -- --energy` is the white-sky energy test (`render-tests/energy/`):
objects that absorb nothing, under a sky of brightness exactly 1, where every pixel
must average to exactly 1 — any darker is light the tracer lost, any brighter is light
it made up. It has an exact answer, so it needs no references and means the same on
any machine. (Open one case in the browser with `npm run dev` at
`/render-tests/energy/?case=glass`.)

**CI** (`.github/workflows/ci.yml`) runs on every push to `main`: the goldens, the
equation check and the generator checks, the energy test, and `render-diff --smoke --software`, which compiles and renders
every scene for two frames in headless Chrome on SwiftShader (the runner has no GPU)
and fails on a shader error, a JS error or a blank canvas. It compares no pixels —
the references only mean something on the machine that baked them. Run the same
smoke test locally with `npm run render-diff -- --smoke --software` (about 2 min).

## Architecture

Three full-screen fragment shaders run in sequence each frame (driven by `js/PathTracer.js`,
each wrapped in a `ComputeShader` with ping-pong float render targets):

1. **trace** (`glsl/tracer/`) — traces one full light path per pixel and returns a color sample
   (plus first-hit world distance in `.a` for click-to-focus).
2. **accumulate** (`glsl/accumulate/`) — running average of samples across frames
   (the Monte Carlo integration). Resets whenever the camera or a parameter changes.
   When the GPU has headroom, `PathTracer` batches multiple trace+accumulate passes per
   display frame automatically to maximize `spp/s`.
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

The scene's GLSL is written by the scene generator (`js/scenegen/`) from a
JavaScript description (`docs/generator.md`). `npm run gen <scene>` prints it. The
copies in `render-tests/goldens/` catch a change to the generator that alters its
output (`node scripts/gen.mjs --goldens`). They only cover what some scene uses, so
`node scripts/gen.mjs --checks` runs the cases in `render-tests/scenegen/checks.mjs`
too: mistakes the generator must refuse with a clear message, and inputs no scene
uses with the GLSL they must give.

The tracer's files are in four folders, joined in this order: `math/` (math, random
numbers, noise), `rays/` (the Ray struct, reflection and
refraction, the camera, wavelengths), `interact/` (the material structs, the path, the
sky, what happens at a surface, roulette, light aiming), and `trace/` (reading off a hit, raymarch and
raytrace, the bounce loop, subsurface scattering, curved light, the debug views). The
scene chunk goes in before `trace/`, so it may use anything in the first three plus the
shape library.

### The shape library (`glsl/shapes/`)

Two layers. The **vocabulary** (`glsl/shapes/_vocabulary.glsl`: the six simplest
primitives and the `op*` operators) is always compiled. Everything else under
`glsl/shapes/` (fractals, models, tilings, vendor shapes) is found by the generator
and put in a shader only when a scene names it with `lib.*`. A shape file is plain
mathematics in the shape's own coordinates, and what it offers is read from its
function names: `<name>Distance(vec3 p, ...)`, with an optional `<name>Bound`,
`<name>Trace` and `<name>...Data`. So adding a shape is writing one `.glsl` file;
`docs/shape-library.md` is the authority. `glsl/shapes/varieties/` holds equations,
which become shapes another way (`docs/varieties.md`, pulling in `variety.glsl` and
`dualNumbers.glsl` only for scenes that use them).

## Writing a scene

A scene is a folder `scenes/<name>/` containing two files under `src/`:

**`src/scene.js`** — the scene itself: a description built from `js/scenegen`
(`scene({objects, lights, environment, ...})`, `object()`, `sheet()`, `lib.*` shapes and
the methods on them, such as `.repeat()`, `.carve()`, `.clip()`, `.union()`) and
`js/presets` (named materials, `room()`, `sphereLight()`). `lights` and `environment` are
optional organizational groups (single entry or array) flattened into the scene; `objects`
defines the subjects used for the default orbit pivot. Controls are declared where they
are used with `knob()`:
each is a GLSL uniform, a labelled slider in the panel, and a line in the saved
settings. A shape of the scene's own is a `.glsl` file beside it; short pieces of
GLSL (a colour that depends on the point, a bound) are written in the scene file as
`` glsl`...` ``. The complete guide is `docs/scene-authoring.md`; how the generator
works is `docs/generator.md`.

**`src/settings.js`** — saved *values* only: `uiParams` (aperture, focalLength,
exposure, fov, ...), `location` (`{position, facing}` camera pose), `values` (the scene's knobs,
`{name: value}`), and optionally `sky` — `{type:'image', src}` (a `.jpg`, or an HDR
`.hdr` such as `/assets/monkstown_castle_2k.hdr`; default `/assets/office.jpg`),
`{type:'solid', color}`, or `{type:'gradient', top, bottom}`. Knob *declarations* live in `scene.js`; settings only overrides
their values.

In dev mode the UI's **Save to Scene** button writes the current camera/parameters
straight back into the scene's `settings.js`; **Download Settings** downloads the
same file, and **Copy Pose** puts just the camera pose on the clipboard.

The easiest start: copy `scenes/glassball/` wholesale (one glass sphere in a room,
26 lines) and rename it — it shows up on `/` right away.

## Controls

- Keyboard flying: arrow keys translate; `'`/`/` move up/down; WASD + QE rotate.
  Speeds are per second, so heavy scenes fly as fast as light ones. Hold Shift for a
  speed boost; the fly Speed slider lives on the Camera tab. By default the view
  shows a fast noise-free Lit Preview while the camera moves and resumes path
  tracing as soon as you stop (Render tab: Preview While Moving).
- Mouse controls (toggle on the Camera tab): left-drag orbits a persistent pivot
  (starting at the scene's subject center), right-drag or Shift-drag pans camera
  and pivot together, scroll wheel / trackpad pinch zooms toward the pivot, and
  Alt-click or double-click moves both the pivot and Focus Distance to the clicked
  surface.
- Keys: **H** shows/hides the panel, **X** saves the image, **P** pauses/resumes.
- Knobs: double-click a knob's name to reset it to the scene's value; click a
  slider's value to type one.
- UI panel tabs: **Camera** (thin-lens aperture, focus distance, fov, exposure
  (live: it doesn't restart the render), focus-peaking aid, fly speed, mouse toggle,
  Level Camera, Reset Camera, Copy Pose), **Render** (Max Bounces, Aim at Lights,
  Sky Intensity/Rotation, Dispersion (`> 0` turns spectral dispersion on), Scale,
  Preview While Moving, Aspect, live `spp` / `spp/s`, Pause, Reset Samples), **Debug**
  (Lit Preview, Normals, Cost Heatmap, DE Quality), **Export** (Save Image, Save to Scene /
  Download Settings, Auto Save every N spp + optional Stop At N spp, and HD Render:
  locks to a resolution larger than the window with live Exposure, Save, Pause/Resume, and
  Exit controls in the top bar). The top-right HUD shows live `fps · spp/s`. The canvas
  re-fits when the window is resized. Saved images download as
  `<scene>_<spp>spp_<W>x<H>.png`. The whole image is held in memory at once, so about
  4,000 pixels on a side is comfortable.
- An on-screen error box reports GLSL compile errors, and scene errors (a
  description the generator rejects), in-page during development.

## Notes

- Environment textures live in `public/assets/`.
