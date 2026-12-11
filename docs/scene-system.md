# The scene system

The front door to how scenes work: what a scene is to the tracer. To write
one see [scene-authoring.md](scene-authoring.md); for how its GLSL is
generated see [generator.md](generator.md); for materials see
[material-system.md](material-system.md).

---

## The goal

Scenes are written in JS (`src/scene.js`) and the **generator**
(`js/scenegen/`) writes the GLSL when the page loads. The generator writes
only glue; all the mathematics is in hand-written libraries. Every scene in
`scenes/` runs this way.

Two standing rules:

- **The generator writes calls, never mathematics.** If it would need to write
  more than a call and a little arithmetic around it, the library is missing a function.
- **Output reads like clean hand-written code.** Not the tightest code — where
  readability and speed disagree, readability wins and we pay the arithmetic.

---

## The model

**A scene is a list of objects. Each object is one region of space** defined by a
**signed sdf** `s(p)` — positive outside, negative inside, zero on the boundary.
That is the whole primitive. Six walls of a room, the two parts of a cocktail,
the faces of a variety — all are *materials as a function of position over one
region*, not separate objects.

**Objects are declared inner-to-outer.** Declaration order is containment priority
and also breaks the tie at a wall two objects share (the earlier one owns it).

**Trace mode is a per-object flag, not a different kind of object.** The same
signed `s` is drawn either way:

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

- **`trace/hit.glsl` — the classifier.** At a hit it reads every object's sdf
  (`sdfAll`), finds which object's boundary it is on (`|sdf| < AT_THRESH`), finds
  what is on the other side (a second coincident boundary, else the innermost
  containing object, else air), and fills `LocalData`. This replaces the four
  hand-written `setData` wrappers, now deleted (`interaction.glsl` is gone).
- **`interact/path.glsl` — `LocalData` / `Path`.** `LocalData` carries the two
  sides of the interface: `frontID`/`front` and `backID`/`back` (each a `Medium`),
  the `Surface`, and the normal. `Path` carries `Medium medium` + `int region` —
  the medium the ray is currently in. No `Material` ever reaches `LocalData`; a
  Material pairs a surface with *its own* interior, and an interface's two halves
  come from different objects.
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
float    trace_<name>   (Vector tv);                     // when it is intersected exactly
float    march_<name>   (vec3 p);                        // a marched sheet: where the ray stops
```

and the scene as a whole gets the lists `sdfAll`, `sdfOf`, `materialOf`,
`isSheet` (and `insideOf` when light scatters inside something), and the two
functions a ray uses: `sdf_Scene` (everything marched, behind its bounds) and
`trace_Scene` (everything intersected exactly). The normal of an object and
the medium inside it are worked out by the tracer, from `sdfOf` and
`materialOf`. [generator.md](generator.md) §2 has all of it.

Two facts about the structure:

- **One shape can fill several regions.** An object with several materials
  is one evaluation feeding several regions
  (`sdf_cocktail(p, out cocktail_glass, out cocktail_liquid)`), so `sdfAll` is
  organised by shape, not by region. Splitting them would evaluate the shape
  twice.
- **Bounds are for marching only, and live only in `sdf_Scene`.** Never in
  `sdfAll`: the classifier tests `|sdf| < AT_THRESH`, so a distance cut short
  by a bound there would stop an object being recognised at its own surface.

The generator works out what an author would forget: the divisor for a
displacement, how far each change pushes a bound, which objects are marched
and which intersected exactly, and the switches (`SCENE_SUBSURFACE`,
`SCENE_HAS_MEDIA`, `SCENE_AMBIENT_MEDIUM`) that compile whole parts of the
tracer away.

---

## The library (`glsl/shapes/`, math only)

Plain functions of a point and some floats — no structs, no `Frame`, no
`Material`. Two layers: the always-compiled vocabulary (primitives and the
`op*` operators, `glsl/shapes/_vocabulary.glsl`) and the catalogue (models,
fractals, tilings, vendor shapes), included only when a scene names
it. [shape-library.md](shape-library.md) is the authority. The old struct-based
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
| `cocktail` | one shape → two regions; a shared wall; one bound for both; a library file pasted in |
| `proto` | many objects; marched + analytic mixed; material as a field of position |
| `rock` | displacement in the sdf; one height field driving geometry AND colour; Lipschitz divisor; bound inflation |
| `subsurface` | the medium walk; nested regions; non-air/non-air interface; `SCENE_SUBSURFACE` |
| `transform` | rotation + non-uniform scale with no normal fixup (chain rule); a lattice as one object |
| `sheet` | surface trace; front/back materials; index-matched crossing; image sky |
| `variety-barth` | equation → sdf; the signed-sdf / abs-at-marcher idiom; surface vs volume as one flag |

All eight run. `transform` and `glassball` confirmed ~120 fps; `cocktail` matches
its legacy twin once lighting is equalised (wall albedo drives path length).

---

## Where we are

Every scene in `scenes/` is generated from a `src/scene.js` description; no
scene GLSL is hand-written. `legacy/` holds the old scenes and demos that were
not ported (excluded from the build). Current state and open items:
[ROADMAP.md](../ROADMAP.md).
