# Path tracer audit · 16 December 2026

**Follow-up.** The findings below record the original measurements.
Reflection now preserves the incident medium, the cup has gold over porcelain,
the ellipsoid uses a scaled sphere, the bangle checks along each flight and
graded rays use arc length. The one-normal bump approximation remains intentional.
The [geometry suite](../../render-tests/scenegen/geometry.js) checks the fixes.
The diagnostic still runs both bangle algorithms to illustrate their difference.
The [geometry audit](../geometry-audit.md) follows the fields from the scene API
to the march and records the later fixes.

**Fix what happens at a boundary first.** A material can change which medium a ray occupies without the ray ever crossing a wall. That affects how a scene author can safely combine otherwise sensible presets. The best first regression test is a ray reflecting from the gold rim of the porcelain cup.

**For readability, start with what View source shows.** The tracer already has short, named functions and unusually useful comments about numerical choices. The bigger obstacles are scene definitions hidden behind imports, math compressed into expressions, and long lines in exported shaders.

This review covers the working tree based on `3657e4fc`, including the in-progress interior march and new scene folders. I scanned every entry, then read selected scenes and their paths through the generator and tracer. I did not individually certify each mathematical formula, evaluate the visual quality of every render, or audit the UI, denoiser and deployment pipeline in depth. The audit changes no scene, preset, renderer or reference image.

## Evidence

| Check | Result | What it establishes |
| --- | --- | --- |
| `npm test` | Scene API passed. 49 equations, 9,800 points, worst relative error 2.98e-8 | Agreement with the reference formulas at sampled points |
| `node scripts/audit-scenes.mjs` | 389 prepared, 387 JS and 2 handwritten GLSL | Sources and settings load. No unrecognized saved scene controls, missing uniform names in scene text or out-of-range effective scalar controls were flagged |
| `node scripts/render-diff.mjs --geometry` | 76 passed | Known WebGL samples agree with expectations |
| `node scripts/render-diff.mjs --energy` | 44 passed | Lossless test cases meet the white-sky tolerances. Some noisy cases check the mean only |
| `node scripts/render-diff.mjs --smoke --size 48x36 --frames 1` | 388 passed, one blank | One small sample per scene checks startup, compilation and nonblank output |
| `node scripts/render-diff.mjs --transport-audit` | Five problems reproduced on Metal and again with `--software` | Individual rays reveal errors that can leave a white image white |

**One unresolved smoke result.** [negroniForTwo](../../scenes/negroniForTwo/src/scene.js) was black at 48×36 in the full run. Isolated reruns at that size were black at both one and two samples, with the harness reporting an unknown GPU. It passed at the standard 160×120 size with both one and two samples on Metal, and at 48×36 with one sample on SwiftShader. The failure depends on the test conditions. Capture context loss, shader logs and the raw film before attributing it to the scene.

The [inventory](../../scripts/audit-scenes.mjs) also accepts scene names. Import counts are text searches for the project's conventional paths. A uniform mentioned in a shader may still have no visible effect. The [ray measurements](../../render-tests/scenegen/transportAudit.js) use the real generated shaders in a one-pixel WebGL pass, with default scene controls. They print observations, so a successful command means the measurements ran. Move each corrected invariant into [geometry.js](../../render-tests/scenegen/geometry.js) as a passing assertion. No image comparisons were used to infer these failures.

## Five reproducible transport problems

### 1. A gold finish removes the scattering medium on reflection

**High priority, shared behavior.** In [porcelainTeacup](../../scenes/porcelainTeacup/src/scene.js), `porcelain.where(rim, gilding)` with a gold surface over the same `porcelain.medium` selects an entire material. The generated gold branch starts with the default medium. A ray arriving from inside the cup with mean free path 0.045 reflects off the gold. Its region stays 2, yet its mean free path becomes 0. It now travels ballistically in the same porcelain.

[readSurface](../../glsl/tracer/trace/hit.glsl) reconstructs the incoming medium from the finish at the landing. [scatter](../../glsl/tracer/interact/scatter.glsl) copies that medium back onto the path during reflection. The normal incidence calculation can also see the wrong incoming index.

Keep the incident medium on reflection. For interface optics, use the incident index at the hit, including the local evaluation of a graded index. Keep the existing full-material choice for authors who intend it. Give the cup a gold **surface** over the porcelain **medium**. Test both directions, a painted rim and a clear patch, plus a nested interface. A change to one assignment in scatter alone would leave the index calculation unresolved.

A related authoring trap appears in [beer](../../scenes/beer/src/scene.js). The foam field sets the mean free path and scattering at the boundary. [mediumWalk](../../glsl/tracer/trace/mediumWalk.glsl) then holds those coefficients fixed for the walk. A ray entering through the head carries that behavior into the liquid. Describe this as an entry-based approximation or model the head as a separate region. A spatially varying extinction model needs a different flight sampler.

### 2. A bumped mirror reflects into itself

**High priority, shared behavior.** A horizontal plane with a mirror finish, height `q.x`, and depth 0.1 receives a ray along `normalize(vec3(1, -0.05, 0))`. The incoming dot product with the shading normal is **+0.04969**. The reflected direction has y = **−0.14882**. The ray starts above the plane and hits that same plane again after **0.04123** units.

[The bump helper](../../js/scenegen/emit.js) modifies the normal in place. [Hit construction](../../glsl/tracer/trace/hit.glsl) decides which side was struck before that edit, then stores only the edited normal. [Scattering](../../glsl/tracer/interact/scatter.glsl) uses it for both direction and origin.

Carry both geometric and shading normals. Use the geometric normal for side classification and offsets. Handle directions crossing the wrong geometric hemisphere, even when the shading normal faces the viewer. Test mirror, diffuse and transmission at grazing angles, with zero depth as the control. Keep the sampling density consistent if changing diffuse proposals. Increasing the offset only delays the second hit.

### 3. The ellipsoid can lose an interior ray

**High priority for transmissive geometry.** For radii `[3, 1, 1]`, [ellipsoidDistance](../../glsl/library/shapes/sdf/primitives/ellipsoid.glsl) returns zero at the center. `regionAt` therefore reports air. At `[0.01, 0, 0]` the field is −2.99. A ray along +y should exit at `sqrt(1 - (0.01/3)²)`, about 0.999994. It returns **100**, the sky cutoff.

The denominator guard avoids a division by zero but leaves a false zero and an unsafe interior step. The outer bounding sphere cannot rescue a ray already inside. Test a conservative interior bound such as `minRadius * (length(p / radii) - 1.0)` for positive radii. Check the center, three axes and near-tangent exits, then benchmark thin shapes. Fixing only the center leaves the demonstrated miss. Four scene entries call this primitive directly. The probe uses a synthetic glass ellipsoid.

### 4. The jade bangle skips the hole

**Scene configuration, verified.** [jadeBangles](../../scenes/jadeBangles/src/scene.js) uses the default endpoint check. Start 0.87 units left of the translucent ring's center and fly 1.74 along +x. Both endpoints are inside the tube, at signed distance −0.28. The default reports no crossing. Setting `march: {interior: 'march'}` on the same description finds the first exit at **0.28**.

Use the ordered walk for this ring. Review the concave cases in the inventory next, especially `kleinianPrint`, `kleinianJade`, `pastelGyroid` and `porcelainTeacup`. The scan finds 26 entries compiling the endpoint walk and 5 compiling the ordered one. Compilation alone says nothing about how often a particular path uses it. Keep the cheap test for convex regions. The [documented fallback](../marching.md#flights-inside-scattering-solids) and interior distance quality still matter for fractals. Compare representative images and timing before changing a family.

### 5. Moving a graded lens changes a hit to sky

**Localized to curved rays.** A unit ball with index `1.5 + q.y*q.y` has zero gradient along its x diameter. From its center the ray reaches the wall at 0.99973. Translate both lens and ray origin to x = 120 and the ray sees sky at **0.03**.

[odeMarch](../../glsl/tracer/trace/odeMarch.glsl) compares `length(pos)` with `maxDist`. That defines a sphere about the world origin. Straight rays use a travel distance. Give the curved solver a travel budget measured in arc length and handle the final partial step. If a black-hole model needs an origin-centered escape radius, name it separately. Repeat the translated pair and include a real escape and a captured path.

## Material and generator checks

These examples combine generator probes and source inspection. They are distinct from the gallery defaults.

| Issue | Reproduction and consequence | Suggested test or fix |
| --- | --- | --- |
| Light expression precedence (fixed) | Pass the GLSL expression `1.0 + 2.0` as power and color [0.1, 0.2, 0.3] to [sphereLight](../../js/presets/studio.js). Emission becomes `1.0 + 2.0*vec3(...)`, or [1.2, 1.4, 1.6] instead of [0.3, 0.6, 0.9]. The quad uses the same template. | Both presets now group GLSL operands. A WebGL test covers additive power, conditional color and an integer knob. |
| Saved values bypass constraints (fixed) | [sceneKnobs](../../js/shaderData/knobs.js) accepts saved depth 0 for a valid [0.1, 3] knob. [absorbFor](../../glsl/tracer/interact/material.glsl) divides by that depth. Ordinary integer knobs also accept fractional saved numbers. | Reuse validation on load. Warn and fall back to the declared value for invalid inputs. Cover nonfinite numbers and a changed slider range. |
| Optical ranges (fixed for literals and knobs) | [glass](../../js/presets/materials.js) accepts `{ior: 0, transmit: 2}`. The emitted shader divides by a zero index and treats 2 as a fraction. | Check positive finite indices and unit-interval probabilities for literals and knob ranges in the shared material layer. Keep radiance unrestricted above 1. Document what raw GLSL must guarantee. |
| Float literal spelling (fixed) | [fnum](../../js/scenegen/glsl.js) shortened `1.00000001` to an integer token. | The generator now writes `1.0` for a float slot and tests both signs. |
| March settings (fixed) | [marchBlock](../../js/shaderData/buildShaders.js) accepted a fractional `maxSteps` or infinite tolerance. | It checks positive 32-bit integers for steps and positive finite float32 values for distances, reporting the offending key. |

## What a person sees when reading a scene

**Update after the audit.** The counts and examples below describe the original snapshot. Common constructions now live under [scenes/shared](../../scenes/shared), settings belong to individual views, and the source viewer follows static imports. The longest generated scene line dropped from 681 characters to 109. Transport changes are summarized at the top of this report.

### Make the picture explainable from View source

The [build](../../vite.config.js) exposes the entry and settings as source. Of 389 entries, 46 are at most five lines, 9 re-export another default, 53 import directly from a sibling scene's src directory, 77 import a shared top-level scene module, and 77 import GLSL text directly. These groups overlap. The cost to the reader depends on what the import hides.

- **Keep** [firstSphere](../../scenes/firstSphere/src/scene.js) as the introductory example. One sentence explains why the center is at that height. [grainDetail](../../scenes/grainDetail/src/scene.js) explains why two visually different boards use the same cut. [hopfPorcelain](../../scenes/hopfPorcelain/src/scene.js) delegates the studio while leaving the mathematical construction visible.
- **Expose** the actual source of [kleinianFoamJade](../../scenes/kleinianFoamJade/src/scene.js). The entry is a re-export, its settings switch on jade, and the shape lives in a third folder. Show the imported scene, settings and local GLSL as linked source tabs. Use a project-relative filename and preserve original comments. Check both dev and standalone output.
- **Give shared work a neutral home.** [coxeter4](../../scenes/coxeter4/src/scene.js) reaches into coxeter5 for the family and gasketLimit for settings. Move the common construction and shader together under the scenes tree. Keep the order, choice of section and explanation of the view in each entry. Use a named argument for a choice like `printStudy(true)`.
- **Compare the differences before merging.** The entry and settings texts for gasketFive, gasketSix and gasketSphere are identical. Their local shaders differ in the orbit parameter, respectively `6 - 2√5`, `4/3` and `1.5`. Preserve the three pictures. Put the parameter and its geometric meaning in each entry and share the fold. Avoid building a general registry for three examples.

### Make the mathematics readable at the point of use

Across the 126 GLSL files under glsl and 88 under scenes, only four lines exceed 120 characters. The problem in [sevenChamber](../../scenes/sevenChamber/src/chamber.glsl) fits on one short line. Why does a maximum component appear in a sphere distance?

Here is a proposed rewrite of that complete field. The six cutting spheres have radius ½ and centers at ±½ along each axis. The nearest center is on the signed axis with the largest absolute coordinate. Expanding the squared distance gives the expression below.

```glsl
float sphericalChamberDistance(vec3 p, float radius){
    float outerSphere = length(p) - radius;

    // Subtract the nearest of the six spheres centered on the signed axes.
    vec3 a = abs(p);
    float nearestAxis = max(a.x, max(a.y, a.z));
    float distanceSquared = dot(p, p) - nearestAxis + 0.25;
    float cavity = sqrt(max(0.0, distanceSquared)) - 0.5;

    return max(outerSphere, -cavity);
}
```

For the matching [scene](../../scenes/sevenChamber/src/scene.js), keep its imports and give the single object a name. Applying the rotation directly makes the placement visible.

```js
const {sphericalChamber} = shapes(source);
const chamber = solid('chamber', {
    shape: sphericalChamber({radius}),
    material: stone,
});

export default scene({
    objects: [diagonal(chamber)],
    environment: studio(),
    march: {epsilon: 0.000012, normalEpsilon: 0.000024, maxSteps: 480},
});
```

For [the Coxeter family](../../scenes/shared/coxeter/family.glsl), keep standard symbols for the quadratic coefficients. State the invariant once and separate folding, clearance and inversion into paragraphs. Explain the roles of 2.473, 0.75 and the cutoff in the coordinates where they apply. Use [lightSampling](../../glsl/tracer/interact/lightSampling.glsl) as a model. Its chord-length comment explains a numerical decision that a future editor could easily undo.

### Treat editable generated GLSL as part of the product

**102 scene chunks have a line longer than 160 characters.** For comparison, only three lines across all 387 JS entries exceed that length. Run `node scripts/gen.mjs hopfPorcelain` and `node scripts/gen.mjs woodSlab`. They illustrate two different causes.

1. [ceramicFibers.js](../../scenes/shared/hopf/ceramicFibers.js) joins 16 points onto a 681-character line. Emit one vector per line as [pointCloudDistance](../../js/presets/patterns.js) already does. This change belongs in the helper that knows the array.
2. [woodSlab](../../scenes/woodSlab/src/scene.js) expands the same coordinate transform three times across pigment and roughness. Its longest line is 272 characters. Let [the procedural presets](../../js/presets/procedural.js) provide a local cut coordinate and a shared height when both channels use it. Emit these inside the selected branch. Leave unused channels out and preserve the distinct sample positions used for finite differences.
3. Protect exported text with small, reviewed examples for a single finish, a masked finish, and a bumped material. Check meaningful structure such as one point per line and one evaluation per shared expression. A global line-length gate would miss the chamber example and penalize clear formulas.

### Keep the material vocabulary small

The separation of [pattern samples](../../js/presets/procedural.js), [finished presets](../../js/presets/procedural.js) and [tracer records](../../glsl/tracer/interact/material.glsl) is worth keeping. The same stone can feed pigment, relief and absorption. The tricky part is understanding what changes together.

| Author action | Behavior worth making explicit |
| --- | --- |
| `walnut({bump: 0})` | Zero removes relief. The separate `textured` option controls pore pigment and roughness. [The guide](../material-fields.md) already describes the roughness distinction. |
| `.with({bump: null})` | Removes normal perturbation. It does not reverse pigment or roughness already baked into the preset. |
| `.where(mask, gold)` | Replaces the whole material, including the medium. Put this warning next to the first mask example. |
| Adding transmission and scattering to colored marble | Retains the diffuse tint, which also multiplies transmission. Adding absorption applies a second, distance-dependent tint. [honeyAgate](../../scenes/honeyAgate/src/scene.js) is a useful teaching example. |
| `light({emit})` | The default white diffuse surface remains. It emits and reflects. Make that choice visible when explaining lamp energy. |

Prefer a small table like this alongside the authoring guide. Keep the historical design discussion in [material-system.md](../material-system.md) clearly separated from the implemented rules. Avoid more aliases for existing operations.

## Suggested sequence of changes

1. **Lock down ray behavior.** Turn the cup, mirror, ellipsoid and translated lens probes into individual regression tests as each fix lands. Test the jade configuration separately. Save camera-matched references before changing transport and review differences deliberately.
2. **Harden the authoring boundary.** Add the light expression and saved-depth cases to the API suite. Cover optical ranges, float spelling and marching inputs. Keep raw GLSL available for experiments.
3. **Make one family exemplary.** Start with sevenChamber and its related mirrors. Include their shared source in the viewer, explain the geometry, and verify that a reader can find the shape, finish, orientation and lighting. Compare renders on the same machine before extending the pattern.
4. **Improve generated text in two small passes.** Wrap the arrays first, then share pattern expressions. Keep these separate from physical fixes so image changes are easy to attribute.

A useful review question for any new scene is whether someone opening it can predict what moving one control will do, find the relevant equation, and tell which approximation might fail. A short file can do that. A long file can too.
