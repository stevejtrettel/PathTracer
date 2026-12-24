# PathTracer

Explore mathematical surfaces, glass and curved light with a progressive
WebGL2 path tracer. Each sample traces a random light path per pixel. Hold
the camera still to watch the noise fade.

## Run your first scene

Use Node.js 24 (the version used in CI) and a browser with WebGL2 and
floating-point render targets (`EXT_color_buffer_float`).

```sh
npm ci
npm run dev firstSphere
```

Both `npm ci` and `npm install` download four OIDN models (about 24 MiB)
from a pinned revision on GitHub. Setup verifies SHA-256 checksums and
reuses valid files in the ignored `weights/` directory. If you disable
install scripts, run `node scripts/oidn-weights.mjs` before starting Vite.

This opens [a sphere in the studio](scenes/firstSphere/src/scene.js).
Drag to orbit and double-click the sphere to focus. Press **P** to pause
and **X** to save a PNG. Run `npm run dev` to browse all scenes at the
server's root URL.

## Render to a file

Write a picture without opening a window. The command uses the scene's saved
camera, your installed Chrome and this machine's GPU.

```sh
npm run render -- glassball
npm run render -- honeyAgate --size 1600x1200 --samples 400 --denoise --out honey.png
```

The default is 1200x800 at 200 samples per pixel, written to
`renders/<scene>.png`, which Git ignores. A scene with its own aspect ratio
fills as much of the size as fits. `--denoise` needs WebGPU.

If you work with an AI assistant, point it at [AGENTS.md](AGENTS.md): a
one-page map of the scene format, the commands and the house rules.

## Compare a render with its denoised image

With WebGPU available, click **Denoise**. Render pauses at its
current sample count. The tracer devotes each frame to filling any
missing guide samples, then filters the frozen image and shows **Denoised**.
**Standard** uses one guided HDR filter. **High** also cleans the albedo
and normals before filtering the light.

Switch between **Render** and **Denoised** to compare the same light
samples. Press **Resume** or **P** to return to the raw image and keep sampling. Both images stay
available with their own counts. Click **Denoise** again to reuse the
guides and update the result. Cancel keeps your last result and leaves
Render paused. Moving the camera, editing the scene or changing resolution
starts fresh.

Filtering runs locally with Open Image Denoise weights via WebGPU. The
browser loads only the models it needs on request. Use localhost or HTTPS.
Rendering and guide inspection work with WebGL2 alone.

## Browse the gallery

Run `npm run dev` and open **Getting Started**. Click a picture to run a
scene. Choose **Lesson & source** to see the code and an experiment to try.
Use **Next** and **Previous** to read through the lessons. To make a change,
edit the file shown above the code in your editor and save it.

Inside any running demo, click **`</>` (View source)** in the panel header
to read `scene.js` (or `scene.glsl`) and `settings.js`. Press **Esc** to
return to the render. Other tabs show the local and shared JS and GLSL files
used by the scene. Standalone builds include the same sources and comments.

The [23 lessons](scripts/getting-started.mjs) use JavaScript and the public
library. Each folder runs independently with `npm run dev <name>`.

| Lessons | Chapter | Start here |
| --- | --- | --- |
| 01–04 | Your first scene | [Place a sphere](scenes/firstSphere/src/scene.js) and build up to a collection. |
| 05–09 | Working with geometry | [Measure four shapes](scenes/basicShapes/src/scene.js), [hinge a book cover](scenes/hingedBook/src/scene.js) and build a [fluted vase](scenes/flutedVase/src/scene.js). |
| 10–14 | Working with materials | [Paint a pebble](scenes/paintFinish/src/scene.js) and compare metal, glass, wood and stone. [Reuse a glaze](scenes/vaseGlazes/src/scene.js) on two vases. |
| 15–19 | Building a world | [Choose an environment](scenes/chooseEnvironment/src/scene.js), then build a studio from a sky, floor and lights. Try the optional [beam in fog](scenes/fogBeam/src/scene.js). |
| 20–22 | Taking a photograph | [Frame the shot](scenes/cameraFrame/src/settings.js), set focus and save both the settings and the image. |
| 23 | Putting it together | [Photograph your vase](scenes/vaseStillLife/src/scene.js) in a [window-lit still life](docs/gallery/vaseStillLife.jpg). |

The other collections let you pick a topic directly.

| Collection | What to try |
| --- | --- |
| Shapes | Compare [solids and surfaces](scenes/sheet/src/scene.js) or cut a hole through a block. |
| Materials | Choose a finish, vary its properties with [material fields](docs/material-fields.md), combine finishes and write a custom preset. Explore optics with [a prism](scenes/prismSpectrum/src/scene.js) and [a variable index](scenes/indexCubes/src/scene.js). |
| Math | Explore the [Math gallery](docs/math-gallery.md), from algebraic surfaces to Riemann surfaces. |
| Showcase | Explore selected finished renders. |

**Archive** lists scenes outside the five collections. It skips
[earlier versions](scripts/gallery-predecessors.mjs) while their replacements
are featured. Search and direct links still reach every scene. Add lessons to the
[course outline](scripts/getting-started.mjs) and other selections to
the [gallery list](scripts/gallery.mjs). Scene folders and CLI names stay the same.

The [gallery review](docs/gallery-review.md) records the planned collections
and recommendations for scenes in the archive.

Lesson and showcase previews ship with the source. To add local thumbnails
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
cp -R scenes/firstSphere scenes/myScene
npm run dev myScene
```

Open `scenes/myScene/src/scene.js`. Change the ball's position from
`[0, 1, 0]` to `[0, 1.2, 0]` and watch the shadow detach. Use **Save to Scene**
to keep your camera and controls in `src/settings.js`.

| Goal | Start here |
| --- | --- |
| Build a scene in JavaScript | [Scene authoring](docs/scene-authoring.md) |
| Create or edit a material | [Start from scratch or a preset](docs/scene-authoring.md#creating-a-material) · [Property defaults](docs/scene-authoring.md#material-properties) |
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
the tracer, controls, scene and settings source files, OIDN models and third-party notices.
The browser compiles the shader for its GPU when the page opens.

## Publish the gallery on GitHub Pages

In the repository’s **Settings → Pages**, choose **GitHub Actions** as the source.
The [Pages workflow](.github/workflows/pages.yml) publishes the gallery on
pushes to `main`. For a manual redeploy, open **Actions → Deploy gallery to
GitHub Pages → Run workflow** and select `main`. The deployment job links to the site.

To test the published version locally, run the following after `npm ci`.

```sh
npm run build:gallery
npm run preview:gallery
```

The build checks navigation, scene links and search previews, then leaves a
static site in `dist/gallery/`. It includes every scene, the lessons, the
archive and the previews in `docs/gallery/`. Local test thumbnails stay on
your machine. All scenes share the renderer and denoising models. The site
works under a project directory such as `/PathTracer/` or at the domain root.
Use `npm run dev` for local editing and **Save to Scene**.

## Architecture

[PathTracer.newFrame](js/PathTracer.js) chooses what to sample and what
to show. [One shader](glsl/tracer/main.glsl) samples the scene and averages
the result. [Display](glsl/display/display.glsl) applies exposure and the
tone curve to light, converts albedo to sRGB and maps signed normals to RGB.

- [Film](js/Film.js) keeps an average and the latest picking distance in
  one floating-point image. Sample one replaces the old image. Sample
  `n` gets weight `1/n`. Render and the temporary preview share a spare
  image for the next draw. Render can batch samples up to a checkpoint.
- [Guides](js/Guides.js) follows one optical path for both images. At a
  stationary camera, viewing either guide keeps Render going. The first
  filter request or guide view builds up to 64 guide samples per pixel.
  Later requests reuse them. Other diagnostics get the frame to themselves
  and leave the light samples intact.
- [Denoiser](js/denoise/Denoiser.js) owns one manual request and the last
  successful result. [The WebGPU adapter](js/denoise/denoise.js) reads
  the inputs, runs the models and releases their workspaces.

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
raytrace, the bounce loop, subsurface scattering, curved light, the views). The
scene chunk goes in before `trace/`, so it may use anything in the first three plus the
shape library.

### The GLSL library

The [library](glsl/library/) holds reusable GLSL for writing scenes.

| Folder | What lives there | Guide |
|---|---|---|
| [math](glsl/library/math/) | Complex numbers, hyperbolic geometry and reflection chambers, available in every scene | [Shape library](docs/shape-library.md) |
| [shapes](glsl/library/shapes/) | Primitives, models, fractals, tilings and implicit equations | [Shape library](docs/shape-library.md) |
| [modifiers](glsl/library/modifiers/) | Cuts, grooves and other changes to the distance field | [Scene authoring](docs/scene-authoring.md) |
| [materials](glsl/library/materials/) | Procedural wood, stone and ceramics | [Material fields](docs/material-fields.md) |

Constant materials such as glass and metal live in [JS presets](js/presets/materials.js).
Scene-specific GLSL can stay beside the scene that uses it.

#### How shapes load

Every scene has access to [the shared GLSL library](glsl/library/library.glsl).
You can call its functions directly from handwritten GLSL. The JS generator
reads shape signatures such as `ballDistance(vec3 p, float radius)` to provide
constructors such as `lib.ball({radius: 1})`. When adding a shared shape,
include its file in `library.glsl`. See [Shape library](docs/shape-library.md).

[Variety equations](docs/varieties.md) are special. The generator translates
the formulas a scene uses into GLSL for their values and gradients, adding
second derivatives when needed.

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
`js/presets` (named materials, `room()`, `sphereLight()`). Put subjects in `objects`. The tracer intersects
`lights` and `environment` first, then marches the subject SDF up to that hit.
Try `environment: studio()`. The preset uses [traced primitives](glsl/library/shapes/trace/)
with direct normals. Build subjects from the [SDF library](glsl/library/shapes/sdf/).
See the [gallery style guide](docs/gallery-style.md)
for a complete example. Controls are declared where they
are used with `knob()`:
each is a GLSL uniform, a labeled slider in the panel, and a line in the saved
settings. A shape of the scene's own is a `.glsl` file beside it; short pieces of
GLSL (a color that depends on the point, a bound) are written in the scene file as
`` glsl`...` ``. The complete guide is `docs/scene-authoring.md`; how the generator
works is `docs/generator.md`.

The scene also owns its sky and marching distances. Omit `sky` for a dark solid
color, or supply `{type: 'solid', color}` or `{type: 'gradient', top, bottom}`.
For windows and reflected room detail, use the
[windowRoom preset](docs/scene-authoring.md#window-light). The generator works out which shader
features the scene needs from its materials and media.

**`src/settings.js`** saves a view as one default export. It holds the camera
pose and orbit target (`camera`), engine controls (`uiParams`),
scene knob overrides (`values`) and an optional width/height ratio (`aspect`).
Omit `aspect` to fill the window. A knob without a saved value starts at its
declaration in `scene.js` or, for handwritten scenes, `settings.scene.knobs`.

In dev mode the UI's **Save to Scene** button writes the current camera/parameters
straight back into the scene's `settings.js`; **Download Settings** downloads the
same file, and **Copy Pose** puts the camera and its pivot on the clipboard.
To place a camera by hand, use [orbitView](scenes/cameraFrame/src/settings.js)
with a target, distance and angles in degrees.

## Controls

- Keyboard flying: arrow keys translate; `'`/`/` move up/down; WASD + QE rotate.
  Speeds are per second, so heavy scenes fly as fast as light ones. Hold Shift for a
  speed boost; the fly Speed slider lives on the Camera tab. By default the view
  uses Optical Preview to follow glass and mirror paths while moving.
  The preview accumulates at the new pose for 200 ms before path tracing
  resumes. Choose Lit Preview or Keep rendering under **Views → While moving**.
- Mouse controls (toggle on the Camera tab): left-drag orbits a persistent pivot
  (starting at the camera target when specified), right-drag or Shift-drag pans camera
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
  Lock the composition, pause, resume and save from any tab.

| Tab | Controls |
| --- | --- |
| Scene | Scene parameters, room lighting, sky and saving or downloading scene settings |
| Camera | Aperture, focus distance, field of view, focus peaking, fly speed, mouse controls and pose |
| Views | Render, navigation preview, first surface, through optics, cost heatmap, distance estimator quality and focus peaking |
| Render | Aspect, resolution, sampling, denoising and automatic saves |

Choose the framing and resolution in **Render**. Live fills the largest
area of the window that fits the chosen aspect. The first resolution in
the menu is the live image size in pixels. Larger presets use standard long
edges such as 1920, 2560 and 3840 pixels. The shorter edge follows the aspect.
You can also enter a custom width or height for a print. Only pressing the
footer button applies the new resolution.

**Continue Render** locks the camera, scene and resolution and keeps the
current image, guides and last denoised copy. **Start New Render** means the
chosen pixel dimensions differ and sampling will restart. The button
shows the actual output size from every tab.

**Return to Live** unlocks editing. If the viewport still uses the same
traced dimensions, sampling continues uninterrupted. The button warns
when returning to the viewport will reset the image. Save first in that case.

**Save** and **X** capture the displayed image. Automatic saves
always use Render and its own sample count, even while viewing a guide or
an older filtered image. **Stop At** saves once and pauses.

While locked, you can still inspect views, adjust exposure, denoise and save.
The preview fits the window. The PNG keeps the locked resolution and
downloads as `<scene>_<spp>spp_<W>x<H>.png`. The whole image is held in GPU
memory at once. At 3840 × 2560 each floating-point image takes 150 MiB.
Denoising also needs guide images, CPU copies and WebGPU workspace.

During development, an on-screen error box reports shader compilation errors
and scene descriptions the generator rejects.

## Verification

```sh
npm test
npm run render-diff -- --geometry --software
npm run render-diff -- --compile --software
npm run render-diff -- --smoke --software
npm run render-diff -- --energy --software
```

The first command checks scene descriptions, formula values and gradients, and
that every scene generates. Run `npm run gen glassball` to inspect one shader.

The browser tests need Chrome or Chromium. Set `CHROME_BIN` to its
executable if necessary. The geometry test runs the generated GLSL at known
points and reads back distances, region membership and material values.
The compile test checks that every scene's shader compiles and links, without
drawing. The smoke test renders every scene at two samples per pixel, or only
the scenes named after it. The energy test compares small scenes with known
radiance, including clear glass under a white sky and a glowing sheet under a
black sky.

[CI](.github/workflows/ci.yml) runs all of these on every push, but draws only
a fixed set of fifteen scenes: without a GPU the first draw of a scene takes
seconds. Drawing every scene is a job started by hand from the Actions tab.

On a machine with WebGPU, run `npm run render-diff -- --denoise` to
exercise both quality settings, guide reuse, interleaved sampling,
picking, cancellation and PNG checkpoints in Chrome.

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

See [third-party notices](public/third-party-notices.txt) for math code,
the WebGPU adapter and model weights. Each standalone build includes the full shared GLSL
library.

## License

Copyright (C) 2020-2026 Steve Trettel.

PathTracer is free software: you can redistribute it and modify it under the
terms of the GNU General Public License, version 3 or any later version. It
comes with no warranty. See [LICENSE](LICENSE) for the full terms. Pictures
and other output you make with it are your own.
