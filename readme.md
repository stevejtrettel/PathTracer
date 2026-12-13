# PathTracer

Explore mathematical surfaces, glass and curved light with a progressive
WebGL2 path tracer. Each sample traces a random light path per pixel. Hold
the camera still to watch the noise fade.

## Run your first scene

Use Node.js 24 (the version used in CI) and a browser with WebGL2 and
floating-point render targets (`EXT_color_buffer_float`).

```sh
npm ci
npm run dev glassball
```

This opens [a glass sphere in a room](scenes/glassball/src/scene.js).
Drag to orbit and double-click the sphere to focus. Press **P** to pause
and **X** to save a PNG. Run `npm run dev` to browse all scenes at the
server's root URL.

## Browse the gallery

The two featured renders ship with the source. To add local thumbnails
and a contact sheet (`contact.jpg`), run the
following command with Chrome installed. Set `CHROME_BIN` to the executable
if needed. Refresh the gallery after rendering.

```sh
npm run render-diff -- --thumbnails --size 216x162 --frames 96
```

Append scene names to refresh just those images. The sheet includes
all available scene previews in `render-tests/thumbnails/`. These files
stay local and separate from the comparison references.

## Make it yours

```sh
cp -R scenes/glassball scenes/myScene
npm run dev myScene
```

Open `scenes/myScene/src/scene.js`. Change the ball's `ior` from `1.5` to
`1.1` and watch how the room appears through the glass. Use **Save to Scene**
to keep your camera and controls in `src/settings.js`.

| Goal | Start here |
| --- | --- |
| Build a scene in JavaScript | [Scene authoring](docs/scene-authoring.md) |
| Explore wood and ceramics | [Finish workshop](docs/material-fields.md#wood-and-ceramics) |
| Customize wood and stone | [Materials workshop](docs/material-fields.md#materials-workshop) |
| Write GLSL directly | [Handwritten ring and floor](scenes/handwritten/src/scene.glsl) |
| Define a surface by an equation | [Varieties and automatic differentiation](docs/varieties.md) |
| Follow a light path through the shader | [Tracer walkthrough](glsl/tracer/readme.md) |
| Understand generated code | [Generator guide](docs/generator.md) |
| Check current limitations and plans | [Roadmap](ROADMAP.md) |

To publish an interactive scene, run `npm run build myScene`. Preview it
with `npm run preview myScene` or serve the contents of `dist/myScene/`
from any directory on a web server.

Vite generates the scene GLSL once during the build. The output includes
the tracer, controls, saved settings, third-party notices and the local
sky image if the scene uses one. External sky URLs still need network
access. The browser compiles the shader for its GPU when the page opens.

## Architecture

Three full-screen fragment shaders run in sequence each frame (driven by `js/PathTracer.js`,
each wrapped in a `ComputeShader` with ping-pong float render targets):

1. **trace** (`glsl/tracer/`) — traces one full light path per pixel and returns a color sample
   (plus first-hit world distance in `.a` for click-to-focus).
2. **accumulate** (`glsl/accumulate/`) — running average of samples across frames
   (the Monte Carlo integration). Sample one starts the image. Sample `n` gets
   weight `1/n`. Moving the camera or changing a trace control restarts the average.
   Display controls such as exposure leave it intact.
   When the GPU has headroom, `PathTracer` batches multiple trace+accumulate passes per
   display frame automatically to maximize `spp/s`.
3. **display** (`glsl/display/`) — tone mapping (ACES) + gamma, drawn to the canvas.

GLSL files are imported into JS as strings by `vite-plugin-glsl`, which also resolves the
`#include` directives inside them.

### The trace shader

`glsl/tracer/tracer.glsl` is the whole shader, top to bottom: a list of `#include`s in
the order they are joined. Two of its lines are filled in by
`js/shaderData/buildShaders.js` when the shader is built:

```
#pragma generated     the marching numbers a scene may set, and a uniform for every knob
#pragma scene         the scene GLSL, written by hand or generated from src/scene.js
```

The scene's GLSL is written by the scene generator (`js/scenegen/`) from a
JavaScript description (`docs/generator.md`). `npm run gen <scene>` prints it.

The tracer's files are in four folders, joined in this order: `math/` (math, random
numbers, noise), `rays/` (the Ray struct, reflection and
refraction, the camera, wavelengths), `interact/` (the material structs, the path, the
sky, what happens at a surface, roulette, light aiming), and `trace/` (reading off a hit, raymarch and
raytrace, the bounce loop, subsurface scattering, curved light, the debug views). The
scene chunk goes in before `trace/`, so it may use anything in the first three plus the
shape library.

### The GLSL library

The [library](glsl/library/) holds reusable GLSL for writing scenes.

| Folder | What lives there | Guide |
|---|---|---|
| [shapes](glsl/library/shapes/) | Primitives, models, fractals, tilings and implicit equations | [Shape library](docs/shape-library.md) |
| [modifiers](glsl/library/modifiers/) | Cuts, grooves and other changes to the distance field | [Scene authoring](docs/scene-authoring.md) |
| [materials](glsl/library/materials/) | Procedural wood, stone and ceramics | [Material fields](docs/material-fields.md) |

Constant materials such as glass and metal live in [JS presets](js/presets/materials.js).
Scene-specific GLSL can stay beside the scene that uses it.

#### How shapes load

Two layers. The **vocabulary** (`glsl/library/shapes/_vocabulary.glsl`: the six simplest
primitives and the `op*` operators) is always compiled. Everything else under
`glsl/library/shapes/` (fractals, models, tilings, vendor shapes) is found by the generator
and put in a shader only when a scene names it with `lib.*`. A shape file is plain
mathematics in the shape's own coordinates, and what it offers is read from its
function names: `<name>Distance(vec3 p, ...)`, with an optional `<name>Bound`,
`<name>Trace` and `<name>...Data`. So adding a shape is writing one `.glsl` file;
`docs/shape-library.md` is the authority. `glsl/library/shapes/varieties/` holds equations,
which become shapes another way (`docs/varieties.md`, pulling in `variety.glsl` and
`dualNumbers.glsl` only for scenes that use them).

## Writing a scene

Each scene has a `settings.js` file and one scene source under `scenes/<name>/src/`.

**`src/scene.glsl`** lets you write the scene by hand. Copy
[handwritten](scenes/handwritten/src/scene.glsl) and its settings, or start
with an editable copy of any generated scene.

```sh
npm run gen -- glassball --export myGlass
npm run dev myGlass
```

This creates a new folder with the GLSL, camera, controls and shader options.
The two scenes are independent. See [Writing a scene](docs/scene-authoring.md)
for how the pieces fit together.

**`src/scene.js`** — the scene itself: a description built from `js/scenegen`
(`scene({objects, lights, environment, ...})`, `solid()`, `surface()`, `lib.*` shapes and
the methods on them, such as `.repeat()`, `.carve()`, `.intersect()`, `.union()`) and
`js/presets` (named materials, `room()`, `sphereLight()`). `lights` and `environment` are
optional organizational groups (single entry or array) flattened into the scene; `objects`
defines the subjects used for the default orbit pivot. Controls are declared where they
are used with `knob()`:
each is a GLSL uniform, a labelled slider in the panel, and a line in the saved
settings. A shape of the scene's own is a `.glsl` file beside it; short pieces of
GLSL (a colour that depends on the point, a bound) are written in the scene file as
`` glsl`...` ``. The complete guide is `docs/scene-authoring.md`; how the generator
works is `docs/generator.md`.

The scene also owns its sky and marching distances. Omit `sky` for a dark solid
colour, or supply an image path (JPG or HDR), `{type: 'solid', color}` or
`{type: 'gradient', top, bottom}`. The generator works out which shader
features the scene needs from its materials and media.

**`src/settings.js`** saves a view as one default export. It holds the camera
pose (`camera.position` and `camera.facing`), engine controls (`uiParams`),
scene knob overrides (`values`) and an optional width/height ratio (`aspect`).
Omit `aspect` to fill the window. A knob without a saved value starts at its
declaration in `scene.js` or, for handwritten scenes, `settings.scene.knobs`.

In dev mode the UI's **Save to Scene** button writes the current camera/parameters
straight back into the scene's `settings.js`; **Download Settings** downloads the
same file, and **Copy Pose** puts just the camera pose on the clipboard.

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
- **H** switches between the full panel and the sample counter. **Shift+H**
  hides or restores the whole overlay. **P** pauses or resumes, **X** saves
  the image, and **?** in the panel opens the shortcut list.
- Click a slider value to type a number. Press Enter to accept or Escape to
  cancel. Click its name to nudge with **=** and **−**, or double-click the
  name to restore the scene's starting value.
- The footer shows samples per pixel, frame rate and samples per second.
  Adjust **Exposure** even while paused without losing accumulated samples.
  Pause, reset samples and save the image from any tab.

| Tab | Controls |
| --- | --- |
| Scene | Scene parameters and collapsible groups. Expand Room to adjust lighting and walls |
| Camera | Aperture, focus distance, field of view, focus peaking, fly speed, mouse controls and pose |
| Debug | Lit preview, normals, cost heatmap, distance estimator quality and focus peaking |
| Render | Max bounces, light aiming, sky, dispersion, scale, aspect and preview while moving |
| Export | Save or download settings, auto-save intervals, stopping sample count and HD rendering |

**HD Render** locks the resolution and keeps exposure, pause and image saving
available. The preview fits the window. The PNG keeps the full resolution and
downloads as `<scene>_<spp>spp_<W>x<H>.png`. The whole image is held in GPU
memory at once, so the practical limit depends on the device.

During development, an on-screen error box reports shader compilation errors
and scene descriptions the generator rejects.

## Verification

```sh
npm test
npm run render-diff -- --geometry --software
npm run render-diff -- --smoke --software
npm run render-diff -- --energy --software
```

The first command checks scene descriptions, formula values and gradients. Run
`npm run gen glassball` to inspect one shader.

The browser tests need Chrome or Chromium. Set `CHROME_BIN` to its
executable if necessary. The geometry test runs the generated GLSL at known
points and reads back distances, region membership and material values.
The smoke test renders every scene at two samples
per pixel. The energy test compares small scenes with known radiance,
including clear glass under a white sky and a glowing sheet under a black
sky. All three run in [CI](.github/workflows/ci.yml).

### Local render comparisons

Before changing the renderer, save images of the scenes you want to watch.
After each change, compare against the same images.

```sh
npm run render-diff -- --bake glassball gyroid
npm run render-diff -- glassball gyroid
```

Omit the scene names to bake the whole gallery or compare every scene with
a local reference. Use the same browser, GPU, resolution and sample count
for both runs. The defaults are 160×120 and 32 samples per pixel.

Git ignores both `render-tests/baselines/` and `render-tests/diff/`.
The latter shows the reference, current render and amplified difference
side by side. Run `--bake` again when you want to replace the references.

## Third-party material

See [third-party notices](public/third-party-notices.txt) for math code and
the HDR environment. The [vendor models](glsl/library/shapes/vendor/) have individual
licenses, including noncommercial and share-alike terms. Standalone builds
include the shared shape vocabulary and any additional shape files the
scene uses. Review those files and the sky image before distributing a build.
