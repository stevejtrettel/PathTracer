# Notes for AI assistants

PathTracer is a progressive WebGL2 path tracer for mathematical surfaces,
glass and curved light. A person or an assistant writes a scene as a short
JavaScript file, and the program turns it into a shader. This page is the map.
The [readme](readme.md) is the fuller introduction.

## What a scene is

Each scene is a folder with two files.

```
scenes/<name>/src/scene.js      what is in the picture
scenes/<name>/src/settings.js   the camera and the saved control values
```

A scene describes objects by signed distance fields and gives each a material.

```js
import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

export default scene({
    objects: [
        solid('jade', {
            at: [0, 1, 0],
            shape: lib.ball({radius: 1}),
            material: gloss({diffuse: [0.025, 0.32, 0.28]}),
        }),
    ],
    environment: studio(),
});
```

To start a scene, copy one that is close to what you want.

```sh
cp -R scenes/firstSphere scenes/myScene
```

## The commands

```sh
npm install                          # once
npm run gen -- myScene               # print the shader the scene generates
npm run render -- myScene            # write renders/myScene.png
npm run dev myScene                  # open the scene in a browser, with controls
npm test                             # the generator's checks
npm run gen -- --catalogue           # every library shape and its options
npm run gen -- --materials           # every material property and preset
```

`npm run render` is how you see your own work. It takes
`--size WxH`, `--samples N`, `--denoise` and `--out file.png`, uses the
scene's saved camera, and needs Chrome and a GPU on this machine. A quick
look is `--size 600x400 --samples 100`. Add `--denoise` for a clean image at
low sample counts. Look at the picture before saying a scene works: a scene
can generate and compile and still be empty, black or badly framed.

`npm run gen` fails with a message naming the mistake when a scene is wrong.
Read it. The messages say which options a function takes.

## Where to read

| To do this | Read |
|---|---|
| Write a scene, step by step | [docs/scene-authoring.md](docs/scene-authoring.md) |
| See the shapes and operators | [docs/shape-library.md](docs/shape-library.md), `npm run gen -- --catalogue` |
| Draw a surface from an equation | [docs/varieties.md](docs/varieties.md) |
| Use and vary materials | [docs/material-fields.md](docs/material-fields.md), [docs/material-system.md](docs/material-system.md) |
| Match the style of the gallery scenes | [docs/gallery-style.md](docs/gallery-style.md) |
| Understand the generator | [docs/generator.md](docs/generator.md), [docs/scene-system.md](docs/scene-system.md) |
| Understand the tracer | [glsl/tracer/readme.md](glsl/tracer/readme.md), [docs/tracer-notes.md](docs/tracer-notes.md) |

The lessons are the best examples to imitate: `firstSphere`, `firstKnob`,
`porcelainTeacup`, `buildStudio`.

## Where things live

```
scenes/            one folder per scene; scenes/shared/<family>/ for helpers several scenes use
js/scenegen/       the generator: scene description to GLSL
js/presets/        materials, lights, rooms and studios a scene can import
js/                the viewer: camera, controls, panel, denoiser
glsl/library/      shapes, operators, modifiers and material textures, in GLSL
glsl/tracer/       the path tracer itself
docs/              current documentation; docs/history/ holds replaced designs
render-tests/      the checks; scripts/ holds the tools that run them
```

## House rules

- A scene is self-contained. Copying from a sibling scene is fine. Put code
  in `scenes/shared/<family>/` only when several scenes are one family.
- Use materials directly and change them with `.with({...})`. For a
  translucent stone, `marble().with({transmit: 1, meanFreePath: 0.1, depth: 0.5})`.
- Write a camera with `orbitView({target, distance, azimuth, elevation})`
  from `js/Camera.js`. A block of twelve numbers is a pose saved from the viewer.
- Comments are short and say what a thing is or why a number has its value.
  No banners, no history of how the code changed.
- Four spaces, single quotes, a space after commas. Follow the lessons.
- Do not rename a knob or an object without updating the scene's
  `settings.js`: saved values are stored under those names.

## Before you finish

```sh
npm test
npm run render -- myScene
node scripts/render-diff.mjs --smoke myScene     # the scene compiles and draws in the real page
```

If you changed the tracer, the library or the generator, also run
`node scripts/render-diff.mjs --geometry` and `--energy`, and `--smoke` with
no names to draw every scene.

## License

GPL 3 or later. See [LICENSE](LICENSE) and the
[third-party notices](public/third-party-notices.txt).
