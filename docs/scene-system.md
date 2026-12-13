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

**Subjects** have signed distance fields. Each solid region has a
negative interior, a positive exterior and a zero boundary. Sheets
use the zero set alone.

**Environment surfaces** supply an intersection and a normal. A room
can choose a different material for each wall. Lamps can emit light.
Neither needs a slot in the distance array. A surface that encloses a
medium still uses the solid region machinery.

**Objects are declared inner-to-outer.** Declaration order is containment priority
and also breaks the tie at a wall two objects share (the earlier one owns it).

**An SDF can represent a solid or a sheet.**

- **volume** — march `s`. `{s<0}` is solid; the ray refracts/absorbs through it.
- **surface** — march `abs(s)`. The ray stops on `{s=0}` and passes through
  `{s<0}`: the zero set as an infinitely thin two-sided membrane.

The critical invariant: **`abs()` lives only where the ray is marched (a
sheet's `march_` function). The object's own `sdf` stays signed.** So its gradient is a real normal and its sign
is the side, and front/back materials work with no special case in either mode.
A "sheet" is just an object traced as a surface; `isSheet` additionally means "no
interior" (excluded from containment, both sides index-matched).

**Interfaces are classified, not authored.** A surface is the boundary between two
media; which two is worked out at the hit by the engine, from the sdfs. Scenes
never write interface case-analysis.

---

## The engine (built, in `glsl/tracer/`)

- **`trace/hit.glsl`** uses the known ID and analytic normal at an
  environment hit. For a subject hit it samples each region with `sdfAll`.
  `surfaceID` finds the first boundary within `HIT_TOLERANCE`. `otherRegion`
  looks for a shared wall, then an enclosing solid, then open air.
- **`interact/path.glsl`** defines `Path` and `Hit`. The ray travels through
  `path.medium` in `path.region`. At a boundary, `path.hit.front` is the
  medium it came from and `path.hit.back` is the medium it can enter.
- **`trace/stepForward.glsl`** follows the ray to its next surface. A ray
  through wax takes a random walk, a ray in a varying refractive index bends,
  and an ordinary ray travels straight. Each leg picks up absorption and glow.
- **`trace/mediumWalk.glsl`** tests each proposed flight with `insideOf` for
  the current region. If the endpoint lies outside, bisection finds the
  boundary. The walk stops there. A particle changes the direction without
  spending a surface bounce.
- **`trace/pathTrace.glsl`** handles every surface the same way. Collect its
  emission, then call `scatter` to choose the event, apply its tint, run
  roulette and sample the outgoing direction. An internal reflection uses
  one bounce and leaves the ray in the same medium for the next step.
- Each object's material function is generated from values given in JS
  ([generator.md](generator.md) §6).

---

## What a scene supplies

Each object gets, all taking a **world** point (its position is inside):

```glsl
float    sdf_<name>     (vec3 p);                        // signed. always
Material material_<name>(vec3 p, inout Vector n);        // an object
Material material_<name>(vec3 p, inout Vector n, bool front);  // a sheet: two faces
float    bound_<name>   (vec3 p);                        // when it is marched and has one
float    trace_<name>   (Ray ray);                     // when it is intersected exactly
float    march_<name>   (vec3 p);                        // a marched sheet: where the ray stops
```

and the scene as a whole gets the lists `sdfAll`, `sdfOf`, `materialOf`,
`isSheet` (and `insideOf` when light scatters inside something), and whichever intersection
functions it provides: `sdf_Scene` (nearest unsigned distance, using bounds) and
`trace_Scene` (exact subject hits). Traced backdrops and lamps supply
`trace_Environment` and `environmentSurface`. The normal of an SDF object and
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
displacement, how far each change pushes a bound, which objects are marched
and which intersected exactly, and the switches for transport and light aiming.
Each switch appears in the GLSL beside the functions it enables.
[Scene defaults](../glsl/tracer/sceneDefaults.glsl) supply omitted intersection
and light functions.

---

## The shape library (`glsl/library/shapes/`, math only)

The tracer includes [the shared library](../glsl/library/library.glsl)
before inserting the scene. Both handwritten and generated GLSL can call
its functions directly. The equation compiler generates evaluators for the
formulas a scene uses. [shape-library.md](shape-library.md) is the authority. The old struct-based
`glsl/objects/` library is gone; what was not ported lives in `legacy/`.

Varieties are the one other kind: written as an equation in plain float
GLSL, from which the generator writes code giving the value and the gradient
together; `varietyDistance` turns those into a distance
([varieties.md](varieties.md)).

---

## The spec: eight scenes

Each pins down one thing. All are generated from `src/scene.js`; the variety
case is `scenes/variety-barth`.

| scene | pins down |
|---|---|
| `glassball` | the floor: everything analytic, nothing marches |
| `cocktail` | one shape → two regions; a shared wall; one bound for both |
| `proto` | many objects; marched + analytic mixed; material as a field of position |
| `rock` | displacement in the sdf; one height field driving geometry AND colour; Lipschitz divisor; bound inflation |
| `subsurface` | the medium walk; nested regions; non-air/non-air interface; `SCENE_SUBSURFACE` |
| `transform` | rotation + non-uniform scale with no normal fixup (chain rule); a lattice as one object |
| `sheet` | surface trace; front/back materials; index-matched crossing; image sky |
| `variety-barth` | equation → sdf; the signed-sdf / abs-at-marcher idiom; surface vs volume as one flag |

All eight run. `transform` and `glassball` confirmed ~120 fps; `cocktail` matches
its legacy twin once lighting is equalised (wall albedo drives path length).

---
