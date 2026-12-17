# PathTracer gallery handoff

## Start here

Follow the
[gallery house style](../gallery-style.md). Materials and Shapes are illustrated
references with one idea per scene. Reserve custom GLSL recipes for a future
top-level Custom collection. The [bulb sampling test](../../scenes/bulbSampling/src/scene.js)
and the three lighting studies are in the Archive pending their own collections.
The [environment library](../../ROADMAP.md#to-do)
is planned. Put all sculpted geometry in `objects`. Use a preset such as
`environment: studio()` in ordinary scenes. The lighting library builds
exclusively from [trace/](../../glsl/library/shapes/trace). The subject
library lives in [sdf/](../../glsl/library/shapes/sdf).

This is a five-year personal project being cleaned up for others to use and learn from. It's a progressive WebGL2 path tracer with a JavaScript scene library that generates GLSL. The intended readers include mathematicians working with a coding agent, mathematicians writing scenes by hand, and hobby programmers who like math. A readable scene is both a lesson and a working example someone can copy.

Work from the current checkout and preserve any local changes. The first full gallery and material API checkpoint is `6c54a67b`.

## Where things stand

Run `npm run dev` and open the root gallery. The homepage has one illustrated link per collection. The Archive preserves experiments and older work. A scene can stay there even if it also appears in Showcase. Keep existing folder names and URLs stable.

| Collection | What's live | Intended role |
| --- | --- | --- |
| Getting Started | [22 lessons](../../scripts/getting-started.mjs) with [previews](../gallery/lessons.jpg) | A guided course, from [one sphere in a studio](../../scenes/firstSphere/src/scene.js) to a [window-lit still life](../../scenes/windowStillLife/src/scene.js). The first draft is complete. |
| Shapes | Nineteen plates in five groups | [Elementary shapes](../../scenes/elementaryShapes/src/scene.js) and [polyhedra with a projected hypercube](../../scenes/polyhedronStudy/src/scene.js) share a row. Constructive solid geometry closes with [a mug in four stages](../../scenes/mugStages/src/scene.js). [Plane profiles](../../scenes/planeProfiles/src/scene.js), [extrusions](../../scenes/twistedExtrusions/src/scene.js) and [revolutions](../../scenes/profileRevolutions/src/scene.js) lead into [a turned oak bowl](../../scenes/bowlStages/src/scene.js). Repetition shows how [reflection](../../scenes/mirrorDomains/src/scene.js), [translation](../../scenes/gridDomains/src/scene.js) and [rotation](../../scenes/radialDomains/src/scene.js) map samples into the gold region of a single sphere SDF. [A pierced brass lantern](../../scenes/lanternStages/src/scene.js) closes the group by repeating a cutter before subtraction. Surface modifiers compares [worked copper](../../scenes/workedCopper/src/scene.js), [engraved medals](../../scenes/engravedMedals/src/scene.js), [sandstone erosion](../../scenes/sandstoneWear/src/scene.js) and [porcelain fractures](../../scenes/porcelainFracture/src/scene.js), then uses the same seams for cuts and gold repairs in [Kintsugi](../../scenes/kintsugi/src/scene.js). |
| Materials | 20 scenes in four groups | Basic materials (5), Procedural materials (7), Material properties (5) and Combining materials (3). [Twelve trefoils](../../scenes/materialPortrait/src/scene.js) shows the full procedural library at once. [One marble, three finishes](../../scenes/marbleFinishes/src/scene.js) compares polishing, frosting and transmission on the same sculpture. [Colored pencils](../../scenes/coloredPencils/src/scene.js) assign finishes by position. [Gold-rimmed porcelain](../../scenes/porcelainTeacup/src/scene.js) brings both ideas together. The Archive includes the [alabaster lamps](../../scenes/alabasterLight/src/scene.js) comparison of surface color and absorption alongside earlier composition studies. [Index gradient](../../scenes/gradedLens/src/scene.js) is archived for a future advanced optics collection. |
| Math | [All twelve classical portraits are complete](../math-gallery.md). Nine further groups have opening examples. | Explore a visible mathematical feature by changing one control. Cassini remains in the Archive. |
| Showcase | Five selected works including [Negroni for two](../../scenes/negroniForTwo/src/scene.js) and [Opal lamp](../../scenes/opalLamp/src/scene.js) | Finished still lifes and mathematical sculptures. |

The five sections exist. Their boundaries are open for discussion. Review the existing groups before adding more.

## Materials in new scenes

Use [one material API](../scene-authoring.md#creating-a-material) throughout
the gallery. A preset such as `marble()` is a complete material. Use
`material({...})` for a custom set of properties. Each edit returns a new
material, so the original can sit beside its variations.

- Use `stone.with({roughness: 0.08})` for one or more changes.
- For translucent marble use `stone.with({transmit: 1, ior: 1.4, meanFreePath: 0.1})`. The veins stay on the surface.
  Use `patterns.marble()` only when you need an individual part of the pattern.
- For a gilded rim use `porcelain.where(rim, gilding)` with a gold surface over the same `porcelain.medium`. The last matching mask
  wins. An edit after the mask changes both the porcelain and the gold.

See the [property defaults](../scene-authoring.md#material-properties),
migration examples and
[design study with lamp renders](material-api-study/README.md).

## How to design a demo

- Give the reader one question, a visible effect and a short experiment. In `roughness`, two copper spheres serve as references. Moving one slider changes the window reflection in the middle sphere until it matches a neighbor.
- Keep comparisons fair. Reuse the camera, lighting and starting shape when the material changes. Hold the material fixed when comparing geometry. Pick a default view that teaches something before the reader touches a control.
- Follow simple examples with a few beautiful combinations. Make the earlier techniques recognizable in the final source. The lantern combines a hollow form, a repeated cut, a metal preset and a glowing SDF inside the frame.
- Prefer short, self-contained JavaScript scenes using the public library. Start with prebuilt lighting. Save handwritten shader work for lessons that need it. The owner favors photographic results and generated geometry, materials and lighting. Use the procedural rooms and skies instead of importing environment images.

## Suggested first inventory

| Topic | Questions worth teaching | Existing work to inspect |
| --- | --- | --- |
| Basic materials | What do diffuse color, specular tint, gloss and roughness each control? How do presets fill those fields? | `paintFinish`, `roughness`, `metalRings`, `materialPlates` |
| Procedural materials | How do wood, stone and ceramic presets vary? How can one pattern drive color, roughness and bump? How do I write my own? | `grainDetail`, `woodSlab`, `stoneSlab`, `materialFields`, `porcelainStudy` |
| SDF modifiers | How do hammering, fluting, engraving, carving, weathering and displacement change a solid? Why does operation order matter? | `modifierStudy`, `modifierWorkshop`, `flutedVase`, `drilledBlock` |
| Construction | How do profiles become solids? How can I repeat, bend, twist or combine them? | `profiles`, `bendTwist`, `booleanForms`, `softEdges` |
| Lighting and optics | What controls shadow softness, refraction, absorption, scattering and focus? How do nested regions work? | `lightShapes`, `tintedGlass`, `subsurface`, `fog`, `lensFocus`, `bottleLiquid` |

One important design decision is already settled. **Bump belongs to the material. Displacement belongs to the shape.** The wood and some stone presets share a pattern across material properties. Bump changes the shading normal at a hit. Evaluating fine texture during every SDF march was expensive. Keep shape displacement available for actual changes to the silhouette.

## Where to work

- Start with the [README](../../readme.md), [scene authoring guide](../scene-authoring.md), [shape library](../shape-library.md) and [material fields](../material-fields.md). Check the current [scene API](../../js/scenegen/index.js) and [presets](../../js/presets/index.js) against older design notes.
- Each scene has `scenes/<name>/src/scene.js` and `settings.js`. The panel's **View source** button shows those two files in development and standalone builds. A handwritten scene shows `scene.glsl` instead. Additional tabs show scene-local and shared JS and GLSL files reached through static imports.
- [Gallery entries](../../scripts/gallery.mjs) control curation. [The gallery page](../../index.html) handles layout and search. Curated previews go in `docs/gallery/`. Treat images there as documentation of generated scenes.
- For implementation, run `npm test` and `npm run render-diff -- --smoke roughness`, substituting the changed scene names. Inspect actual renders and slider extremes in the browser. The [README](../../readme.md#browse-the-gallery) explains local thumbnails. Check `npm run build roughness` for a standalone build.
