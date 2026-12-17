# The scene system

The front door to how scenes work: what a scene is to the tracer. To write
one see [scene-authoring.md](scene-authoring.md); for how its GLSL is
generated see [generator.md](generator.md); for materials see
[material-system.md](material-system.md).

---

## The goal

The tracer sees the same GLSL functions whether you write them in
`src/scene.glsl` or generate them from `src/scene.js` at page load.
The [handwritten example](../scenes/handwritten/src/scene.glsl) shows the
functions for a ring and a traced floor. The rest of this guide describes the generator.

Two standing rules:

- **The generator writes calls, never mathematics.** If it would need to write
  more than a call and a little arithmetic around it, the library is missing a function.
- **Output reads like clean hand-written code.** Not the tightest code — where
  readability and speed disagree, readability wins and we pay the arithmetic.

---

## The model

**Subjects** have signed distance fields. Built-in subject shapes come
from `shapes/sdf/`. Each solid region has a
negative interior, a positive exterior and a zero boundary. Sheets
use the zero set alone.

**Environment surfaces** come from `shapes/trace/`. They supply an
intersection and a direct normal. A room
can choose a different material for each wall. Lamps can emit light.
Neither needs a slot in the distance array. A surface that encloses a
medium still uses the solid region machinery.

**Emission and aiming are independent.** A lamp filament can be an SDF
with a luminous surface. Only emitters in `lights` with a sampling
distribution enter the aiming tables. A straight ray tests both `lights`
and `environment` before marching `objects`.

**Objects are declared inner-to-outer.** Declaration order is containment priority
and also breaks the tie at a wall two objects share (the earlier one owns it).

**An SDF can represent a solid or a sheet.**

Both march the unsigned gap to the boundary. A solid keeps its signed
distance in `gSDF` for containment. A sheet keeps an unsigned gap there.
Both use the signed field in `sdfOf` for the normal.
A sheet has no interior, so the ray stays in the same medium on either side.

**Interfaces are classified, not authored.** A surface is the boundary between two
media; which two is worked out at the hit by the engine, from the sdfs. Scenes
never write interface case-analysis.

---

## The engine (built, in `glsl/tracer/`)

- **`trace/hit.glsl`** uses the known ID and analytic normal at an
  environment hit. For a subject hit it samples each region with `sdfAll`.
  `surfaceID` finds the first boundary within `HIT_TOLERANCE`. `otherRegion`
  looks for a shared wall, then an enclosing solid, then open air.
- **`interact/path.glsl`** stores the current region ID in `path.region`
  and its optical properties in `path.medium`. At a boundary, `frontID`
  and `backID` identify the regions we came from and can enter.
  `path.hit.front` and `path.hit.back` hold their respective media.
  Both are sampled at the boundary. A graded lens can have a different
  index at the exit than at the entry.
- **`trace/stepForward.glsl`** follows the ray to its next surface. A ray
  through wax takes a random walk, a ray in a varying refractive index bends,
  and an ordinary ray travels straight. Each leg picks up absorption and glow.
- **`trace/mediumWalk.glsl`** asks `firstBoundary` how far each flight can
  travel. Convex regions need only an endpoint test. For a flight that
  can cross a gap, use [interior marching](marching.md#flights-inside-scattering-solids).
  A particle changes the direction without spending a surface bounce.
- **`trace/pathTrace.glsl`** handles every surface the same way. Collect its
  emission, then call `scatter` to choose the event, apply its tint, run
  roulette and sample the outgoing direction. An internal reflection uses
  one bounce and leaves the ray in the same medium for the next step.
- Each object's material function is generated from values given in JS
  ([generator.md](generator.md) §6).

---

## What a scene supplies

For a single subject, the generator writes functions that take a point
in **world coordinates**. Each function handles the object's placement.

```glsl
float    sdf_<name>(vec3 p);                            // signed field
Material material_<name>(vec3 p, inout vec3 n);         // solid
Material material_<name>(vec3 p, inout vec3 n, bool front);  // sheet
float    bound_<name>(vec3 p);                          // optional bound
float    march_<name>(vec3 p);                          // clipped sheet only
```

The scene as a whole supplies `sdfAll`, `sdfOf`, `materialOf`,
`isSheet` (and `insideOf` when light scatters inside something), and `sdf_Scene` (nearest unsigned distance, using bounds). Traced backdrops and lamps use
`trace_Environment` and `trace_Lights` respectively, sharing `environmentSurface`. The normal of an SDF object and
the medium inside it are worked out by the tracer, from `sdfOf` and
`materialOf`. [generator.md](generator.md) §2 has all of it.

Two facts about the structure:

- **One shape can fill several regions.** An object with several materials
  is one evaluation feeding several regions
  (`sdf_cocktail(p, out cocktail_glass, out cocktail_liquid)`), so `sdfAll` is
  organised by shape, not by region. Splitting them would evaluate the shape
  twice.
- **Bounds are for marching only, and live only in `sdf_Scene`.** Never in
  `sdfAll`: the classifier tests `|sdf| < HIT_TOLERANCE`, so a distance cut short
  by a bound there would stop an object being recognised at its own surface.

The generator works out what an author would forget: the divisor for a
displacement, how far each change pushes a bound, and the switches for transport and light aiming.
Each switch appears in the GLSL beside the functions it enables.
[Scene defaults](../glsl/tracer/sceneDefaults.glsl) supply omitted intersection
and light functions.

---

## The shape library (`glsl/library/shapes/`, math only)

The tracer includes [the shared library](../glsl/library/library.glsl)
before inserting the scene. Both handwritten and generated GLSL can call
its functions directly. The equation compiler generates evaluators for the
formulas a scene uses. See [shape-library.md](shape-library.md).

Varieties are the one other kind: written as an equation in plain float
GLSL, from which the generator writes code giving the value and the gradient
together; `varietyDistance` turns those into a distance
([varieties.md](varieties.md)).

---

## Examples

Run `npm run gen -- rock` to see the GLSL for the rock scene.

| Scene | What to look for |
|---|---|
| [glassball](../scenes/glassball/src/scene.js) | A marched glass sphere in a traced room |
| [cocktail](../scenes/cocktail/src/scene.js) | Glass and liquid share a wall and a single bound |
| [proto](../scenes/proto/src/scene.js) | A local tumbler shape and a marble whose finish varies with position |
| [rock](../scenes/rock/src/scene.js) | One height field controls displacement and color |
| [subsurface](../scenes/subsurface/src/scene.js) | A random walk inside a scattering core enclosed in glass |
| [transform](../scenes/transform/src/scene.js) | Nonuniform scaling and a lattice of beads in one region |
| [sheet](../scenes/sheet/src/scene.js) | A sheet tints the grid without bending it. A solid glass ball bends it. |
| [variety-barth](../scenes/variety-barth/src/scene.js) | A polynomial defines a sheet clipped to a ball |
