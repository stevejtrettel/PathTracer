# The scene generator

How `js/scenegen/` turns a scene file into GLSL, and why it is built this
way. To write a scene, read [scene-authoring.md](scene-authoring.md). For
what an object is and how a hit is classified, read
[scene-system.md](scene-system.md).

The generator was rebuilt in December 2026. The record of that work, with
what was measured and tested at each step, is
[history/scene-system-plan.md](history/scene-system-plan.md). The design it
replaced is in the other files of [history/](history/).

---

## 1 · What it is for

A scene is a JS file, `scenes/<name>/src/scene.js`.
`emit(description)` turns what that file exports into one string of
GLSL, which `buildShaders` puts into the tracer at its `#pragma scene`
line (`glsl/tracer/tracer.glsl`). In development this happens on
page load. For a standalone build Vite runs the generator once and bundles
the result. The browser still assembles and compiles the final shader.

Two rules, both from the years the scenes were written by hand:

**The generator writes glue, never mathematics.** Every formula is in a
hand-written `.glsl` file. The [library](../glsl/library/) holds shapes,
surface modifiers and procedural materials. The tracer provides the
material model and shared noise functions. If the
generator wants to write more than a call and a little arithmetic around it,
the library is missing a function. The fixed pieces of arithmetic it does
write are few: moving a point into an object's coordinates, the divisor and
the bound of a displacement, and the dual-number form of an equation
([varieties.md](varieties.md)).

**The output should be easy to follow.** Keep intermediate quantities
named. In equations, reuse dual-number results so that evaluating a
derivative does not repeat the work of computing the value.

---

## 2 · What a scene's GLSL is

The generator writes one block per object, then the lookup functions.
Run `npm run gen -- rock` to see the full scene. This excerpt skips the
definitions of `rockHeight` and `rockTone`. Only the rock needs an SDF slot.

```glsl
const int ID_ROCK = 0;
const int ID_LAMP = 1;
const int ID_CEILING = 2;
const int ID_ROOM = 3;

const int N_OBJ = 1;
float gSDF[N_OBJ];

// ...

const vec3 ROCK_P = vec3(0.0, 2.3, 0.0);

float sdf_rock(vec3 p){
    vec3 q = p - ROCK_P;
    float d = ballDistance(q, 2.0);
    return (ptKnob_rockAmp == 0.0 ? d : (d + ptKnob_rockAmp*rockHeight(q))/(1.0 + abs(ptKnob_rockAmp)*(max(2.33*abs(ptKnob_rockFreq), 1e-6))));
}

float bound_rock(vec3 p){
    vec3 q = p - ROCK_P;
    float d = ballDistance(q, 2.0);
    return d - 0.5*abs(ptKnob_rockAmp);
}

Material material_rock(vec3 p, inout vec3 n){
    vec3 q = p - ROCK_P;
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = mix(vec3(0.40, 0.13, 0.07), vec3(0.80, 0.76, 0.70), rockTone(q));
    m.surface.roughness = sq(mix(0.70, 0.32, rockTone(q)));
    m.surface.gloss     = 0.02;
    return m;
}
```

Ahead of the objects come the scene’s local shape files, its
`glsl:` functions, its fields, and any function several objects share.

### 2.1 What the tracer asks for

The scene supplies the following declarations.

```glsl
const int N_OBJ;  float gSDF[N_OBJ];
void     sdfAll(vec3 p);            // every region's distance into gSDF[]
float    sdfOf(int id, vec3 p);     // one region's distance
bool     isSheet(int id);
Material materialOf(int id, vec3 p, inout vec3 n, bool front);

// Optional groups, with defaults in glsl/tracer/sceneDefaults.glsl
float    sdf_Scene(vec3 p);         // what a ray marches
int      numSphereLights(); SphereLight lightSphere(int i);
int      numQuadLights();   QuadLight   lightQuad(int i);

// only when the scene needs them
int      trace_Lights(Ray ray, inout float stop);
int      trace_Environment(Ray ray, inout float stop);
Surface  environmentSurface(int id, vec3 p, out vec3 n);
bool     insideOf(int id, vec3 p);                           // some region scatters light inside
bool     isMedium(int id);  float indexFieldOf(int id, vec3 p);  // some region bends light
Medium   ambientMedium();                                    // the scene has fog
```

**Render → Sampling → Show Lights to Camera** controls whether camera
rays intersect the scene's entire `lights` list. It defaults to on.
For an unobstructed orbit, set `cameraVisibleLights: false` inside
`settings.js` → `uiParams`. The switch also applies to picking and the
first ray of each preview and denoising guide. Reflections, transmissions,
scattered rays and the sampling tables still use all enabled lamps.
Backdrops and emissive SDF subjects remain visible.

The lists are chains of `if(id == ID_ROCK){ ... }`. GLSL has no way to hold a
function in a table, so a table of functions is written as a chain of ifs,
once for each thing the tracer can ask.

At a subject hit, `hit.glsl` identifies the surface and its neighboring
medium from the signed distances. It samples `sdfOf` four times for the
world-space normal, which also works after displacement and scaling.

`trace_Lights` tests lamps first when visible. Then `trace_Environment`
tests backdrops. Each function shortens the same stopping distance and
returns `ID_NONE` if it finds nothing closer. The earlier hit wins a tie. A closer subject cancels that ID.
Only a ray that reaches the environment evaluates `environmentSurface`.
It supplies the analytic normal and the material at the hit point.
The ray stays in its current medium. Environment IDs start at `N_OBJ`
and never index `gSDF`.

### 2.2 `sdf_Scene` and `sdfAll` are two writings of the same scene

| | `sdf_Scene` | `sdfAll` |
|---|---|---|
| runs | hundreds of times a bounce | at subject landings and region queries |
| bounds | yes: a far object answers with its bound | never |
| holds | nearest unsigned distance among marched objects | one distance per region, signed for solids |

A bound must not appear in `sdfAll`. The classifier tests
`abs(gSDF[i]) < HIT_TOLERANCE`; a distance cut short by a bound there would stop
an object being recognised at its own surface.

Every subject contributes to both functions. Traced lamps and backdrops
contribute to neither.

```glsl
float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_rock = bound_rock(p);
    d = min(d, (b_rock > HIT_TOLERANCE) ? b_rock : abs(sdf_rock(p)));
    return d;
}
```

When displacement is the last operation, its own bound already accounts
for the full height range. The marcher can use that cheap bound down to
`HIT_TOLERANCE`. Other bounds keep the larger `BOUND_MARGIN`.

### 2.3 A shape with several regions

One call computes every region. Evaluating the shape once is the whole
reason such a shape exists.

```glsl
void sdf_cocktail(vec3 p, out float cocktail_glass, out float cocktail_liquid){
    vec3 q = p - COCKTAIL_P;
    filledCocktailGlassDistance(q, 1.0, 1.0, 0.1, 0.3, 0.33333333, cocktail_glass, cocktail_liquid);
}

float sdf_cocktail_glass(vec3 p){
    float cocktail_glass, cocktail_liquid;
    sdf_cocktail(p, cocktail_glass, cocktail_liquid);
    return cocktail_glass;
}
```

`sdfAll` and `sdf_Scene` make the one call. The single-region functions
exist only because a normal is taken of one region at a time.

### 2.4 A sheet

A sheet's `sdf_` stays signed. Its sign is the face and its gradient is the
normal, so front and back need no special case. Wrapping it in `abs()` would
put a crease exactly on the surface, and four taps across a crease return
noise.

An unclipped sheet uses `abs(sdf_name(p))` for both marching and hit
lookup. A clipped sheet also tests its clip. When the clip itself serves
as the bound, the marcher can use the value it already computed.
For example, [the Barth sextic](../scenes/variety-barth/src/scene.js)
limits the sheet to a ball of radius 1.9.

```glsl
float b_barth = bound_barth(p);
d = min(d, (b_barth > BOUND_MARGIN) ? b_barth : max(abs(sdf_barth(p)), b_barth));
```

When the bound is a looser enclosure, a separate `clip_name(p)` tests
the actual edge. Both functions measure the field in world units.

For a surface with defining function f and clip g, marching uses
`max(abs(f), g)`. It vanishes exactly where f = 0 and g ≤ 0. The rim stays
sharp and the normal comes from f alone. A solid instead uses `max(f, g)`,
which includes the cut face.

For surfaces, `sdfAll` uses the unsigned march distance. This keeps `regionAt` from
mistaking the back side for an interior. Normals always use the signed
function through `sdfOf`.

### 2.5 What the generator knows ahead of time

- **Containment.** "Is p inside region k" is not `sdf_k(p) < 0` when regions
  nest: the shell's solid contains the core. `nestedIn:` says what is inside
  what, so `insideOf` holds exactly the terms each region needs:

  ```glsl
  if(id == ID_SHELL){ return sdf_shell(p) < 0.0 && sdf_core(p) >= 0.0; }
  ```

  Straight rays take the nearest wall with
  `min(abs(sdf_shell(p)), abs(sdf_core(p)))` when both shapes are marched.
  Each contributes once, independent of nesting.
- **Scene switches.** Each optional group starts with a `#define` in the
  scene itself. The tracer supplies [defaults](../glsl/tracer/sceneDefaults.glsl)
  for unused intersections and lights, and guards optional transport with
  `#ifdef`.

  | switch | functions supplied by the scene |
  |---|---|
  | `SCENE_MARCH` | `sdf_Scene` |
  | `SCENE_LIGHT_TRACE` | `trace_Lights` |
  | `SCENE_ENVIRONMENT` | `trace_Environment`, `environmentSurface` |
  | `SCENE_SPHERES` | `numSphereLights`, `lightSphere` |
  | `SCENE_QUADS` | `numQuadLights`, `lightQuad` |
  | `SCENE_SUBSURFACE` | `insideOf` |
  | `SCENE_HAS_MEDIA` | `isMedium`, `indexFieldOf` |
  | `SCENE_AMBIENT_MEDIUM` | `ambientMedium` |

- **Routing.** Every subject has an SDF and is marched. Lamps and backdrops
  require an exact hit and normal. Older GLSL exports using `SCENE_EXACT`
  retain their compatibility path. The generator never emits it.
- **Lights.** The sampler picks uniformly among the emitting spheres,
  quads and room panels in `lights`. The first indices select spheres, the remaining ones quads.
  Each lookup function receives an index local to its own table.
  The tracer adds the counts. `sceneDefaults.glsl` adapts older exports
  that used `SCENE_LIGHTS`, a combined count and two output parameters.

### 2.6 How the text is laid out

- Numbers are written where they are used. Only an object's position has a
  name (`ROCK_P`), because it is used in several places.
- A function is one line for each step, with numbered names: `q`, `q2` for
  points and `d`, `d2` for distances.
- A whole number is written `2.0`. Anything else is the shortest decimal that
  gives the same 32-bit float, which is what the GPU computes with.
- A vector whose parts are equal is written with one: `vec3(0.9)`.
- A material's fields have their `=` signs in one column.
- Brackets go round an expression about to be multiplied or divided only
  when it needs them.
- A value given a name in the scene keeps it as a comment:
  `/*latticeHalf*/vec3(2.32, 0.32, 1.32)`.

---

## 3 · The files

| file | job |
|---|---|
| `index.js` | no code: what a scene file imports |
| `check.js` | `fail`, `take`, `nameOK`: catching a mistake in a scene file (§8) |
| `readGLSL.js` | reads function signatures and masks comments without changing source offsets |
| `glsl.js` | the `` glsl`...` `` tag; `lit(type, value)`, the one rule for a value as GLSL text; positions; indenting |
| `declare.js` | `knob()` and `field()`: what a scene declares by name |
| `catalogue.js` | reads GLSL files into shape definitions |
| `shapes.js` | builds `lib` and `shapes(source)`, defines shapes and their methods (§4) |
| `variety.js` | a shape from an equation ([varieties.md](varieties.md)) |
| `equations.js` | an equation as GLSL that gives its value and gradient |
| `materials.js` | what a material is, `.with()` and `.where()` (§6) |
| `honeycomb.js` | builds a shape and its bound from a hyperbolic reflection chamber |
| `scene.js` | builds the description with `solid()`, `surface()` and `scene()` |
| `emit.js` | writes the scene’s GLSL |

`emit.js` asks each shape for its distance and bound. It calls
`materials.js` to write the materials and fog.

Everything with a name (`matte`, `glass`, `room`, `sphereLight`) is in
`js/presets/`. A preset imports from `js/scenegen/`; nothing in
`js/scenegen/` imports a preset.

The shape library is read, not described: `catalogue.js` learns what a file
offers from its function names ([shape-library.md](shape-library.md)), and
`materials.js` reads the fields of the material model out of the structs in
`glsl/tracer/interact/material.glsl`. There is no second list to keep in
step with the GLSL.

---

## 4 · A shape

A shape is an object that writes its own GLSL.

| entry | what it gives |
|---|---|
| `dist(b, p)` | the text of the signed distance at the point `p` |
| `bound(b, p)` | a cheap, safe step outside an enclosure, when available |
| `data` | what a material may ask the shape (`faceData`, ...), each with `call(q)` |
| `regions`, `fill(b, p, into)` | for a shape with several regions, in place of `dist` |

`p` is the *name* of a `vec3` variable, and `b` is the function being
written. `b.let(type, expr)` adds one line to it and returns the new
variable's name. That is the whole mechanism: a method asks the shape it was
called on, and uses the answer.

A method is a few lines. There are three kinds.

**Move the point.** The shape is asked at a new point. So are its bound and its data:

```js
repeat(options){
    const {spacing, limit} = options;  // validation omitted
    return this.#moved('.repeat()', options, p => `opRepLim(${p}, ${F(spacing)}, ${lit('vec3', limit)})`);
}
```

**Change the distance.** The shape is asked first, and its answer is used.
The method can also supply a bound. Rounding leaves it out.

```js
round(r){
    const radius = factor(F(r));
    return this.#changed('.round()', r, d => `${d} - ${radius}`);
}
```

**Two shapes.** `combine` asks both shapes for their distances at the same
point. Profiles and 3D shapes share the same sharp and smooth operations.
The 3D methods also choose a bound and which data the material can use.

### 4.1 The order is the nesting

A chain `.scale(s).rotate(axis, angle).translate(t)` builds the shape in
that order. To evaluate it at p, first subtract t, then undo the rotation,
then divide by s. The distance and bound get the same correction on the
way back. Shape data uses the same local point.

`box.carve().radial(7)` is: `radial` asks `carve`, which asks `box`. So the
point is turned into one wedge, the box is evaluated there and carved there,
and every copy is the same. `box.radial(7).carve()` is: `carve` asks
`radial`, which asks `box`; the carving reads the point before it was turned,
so the ring is carved as one piece.

The design before this one kept a flat list of modifiers and could not say
which was inside which. It needed two rules in place of this: "a repeat goes
before anything that changes the distance", and "carve reads the repeated
point but a cutter reads the unrepeated one". Both are gone, because the
order now says it.

### 4.2 The bound of each method

A bound lets the marcher skip a costly evaluation far from a shape.
Outside the enclosing region, a positive bound must be a safe step toward
the result. Near or inside that region the marcher evaluates the full field.
An absent bound simply means evaluating the field everywhere.

| Method | Bound |
|---|---|
| `carve`, `hammer`, `flute`, `weather`, `crack`, `engrave`, `subtract` | Keep the old enclosure because these operations only remove material. |
| `intersect` | Use the cutter, or the maximum of both bounds when the first shape has one. Even a blended intersection lies inside both inputs. |
| Hard `union` | Take the minimum of both enclosures if at least one saves work. |
| `round`, `shell`, smooth `union` | Drop the inherited bounds. The new zero set can extend beyond them. |
| `displace` | Subtract the largest absolute displacement from the input field. |
| `modify` | Keep the enclosure if the author promises containment. With `grow`, subtract that amount from the input field. |
| `mirror`, `translate`, `rotate`, `scale` | Evaluate the bound at the transformed point. Scaling multiplies distances by the smallest scale. |
| `repeat`, `radial` | Evaluate one copy. The step must still be safe [at cell boundaries](geometry-audit.md#the-nearest-copy). |
| `invert` | Invert the point and convert the step back with `opInvertDistance`. |

### 4.3 Why the field matters

Suppose a method acts on a 1-Lipschitz field d and the resulting region
lies in d ≤ r. For any point y in that region,

    d(x) - r ≤ d(x) - d(y) ≤ |x - y|.

So a positive value of d(x) − r is a safe step. This is the rule in
`offset`. It uses the field the operation acts on. An earlier enclosure
may have a completely different scale.

For example, rescaling a unit ball's field to `0.1*(length(p) - 1)`
leaves its zero set unchanged. Rounding by 0.2 then gives a ball of radius
3. Expanding the original bounding ball by 0.2 would miss the surface.

Displacement by a field h with gradient bound L gives
`(d + amp*h)/(1 + abs(amp)*L)`. The divisor keeps the Lipschitz constant
at most one if d already has that property. A second displacement uses
this whole expression as its input. For custom fields and approximate
distance estimators the author has to judge how reliable the estimate is.

### 4.4 What a shape may ask of its object

A shape is written into one object's functions. `b.owner` is that object:

- `name`
- `once(key, make)`: do something once for this object, however many of its
  functions ask (the sdf, the bound and the march all call `dist`)
- `fresh(stem)`: a function name no other function of the object has
  (`data_rock`, then `data_rock2`)
- `define(text)`: GLSL to put in front of the object's sdf
- `function({name, text, from, shared})`: a GLSL function several objects may
  want, written once. Ahead of every object when `shared`; else in front of
  the first object that asks. Two different texts under one name are refused

Only `variety.js` uses the last three.

### 4.5 Adding a method

1. Write a surface modifier in `glsl/library/modifiers/`. Document its slope
   bound and how far the surface can move. Include its file in
   [library.glsl](../glsl/library/library.glsl).
2. Add the method to the `Shape` class. Read its options with `take()` and
   call `#moved` or `#changed`, supplying a bound when justified.
   See `.hammer()` in [shapes.js](../js/scenegen/shapes.js) for an example.
3. Use it in a scene (`scenes/chain` is the sampler) and check the distance at
   known points in `render-tests/scenegen/geometry.js`.

Profiles in `profiles.js` lift 2D distances into 3D. A bend clips a
revolution with the two end planes. A twist undoes the rotation at z
before evaluating the profile. For an axial separation Δz, turning the
query point into the other slice moves it at most r |k Δz|, where r
is its distance to the axis and k is radians per unit length. Adding
the xy separation gives a bound of √(1 + r²k²) times the 3D separation.
Divide the profile distance by that factor before intersecting with
the end caps. Neither method arbitrarily deforms an existing 3D shape.

---

## 5 · Where shapes come from

[The catalogue](../js/scenegen/catalogue.js) reads two independent sets of
GLSL files. Names may repeat across the two sets.

- **Subjects** come from `shapes/sdf/`. In [shapes.js](../js/scenegen/shapes.js),
  `lib.ball({radius: 1.2})` returns a `Shape` whose `dist` writes
  `ballDistance(q, 1.2)`. Scene-local `shapes(source)` uses the same SDF reader.
- **Lamps and backdrops** come from `shapes/trace/`. In [trace.js](../js/scenegen/trace.js),
  `trace.ball('lamp', {at, radius, material})` returns a complete `Traced`
  entry with calls to `ballTrace` and `ballNormal`. It has no distance field
  or shape methods. The normal is evaluated only for the winning hit.

`scene()` unpacks presets and checks the two lists before collecting controls.
`emit()` sends subjects to `writeObject` and traced entries to `writeTraced`.

The tracer includes [library.glsl](../glsl/library/library.glsl) before
the scene. We [measured the cost of including unused functions](shape-library.md#why-we-include-the-whole-library)
before removing dependency scanning. The generator collects local shape sources alongside knobs and
fields, writing each source once even if several objects use it.

**An equation** (`variety.js`): [varieties.md](varieties.md).

---

## 6 · A material

`material({...})` and `.with({...})` route a flat list of properties to
the GLSL records `m.surface` and `m.medium`. The flat key `emit` sets
`surface.emit` and `glow` sets `medium.emit`. A preset such as `glass` fills in a few fields.
The optional `name` becomes a comment. At an object, `materialOf` reads
this description and `materialBody` writes the assignments in struct order,
starting from `defaultMaterial()`.

The constructor validates the records once. A `.with()` call validates
its patch once and applies it to each selected finish. The generator
reuses the surface and medium records when computing the scene flags.

The generator gives transformed recipe coordinates and relief local
names inside each selected branch. A repeated height expression shares
one value in the finish. The bump helper still evaluates height at each
of its three sample points. Inspect `node scripts/gen.mjs woodSlab` for
an example.

- A positive `medium.meanFreePath` enables the scattering code.
- Any surface can emit. A sphere, quad or room panel in `lights` contributes
  a sampling target when its material can emit. An SDF bulb in `objects`
  contributes emission whenever a path hits it.
- A surface with two faces accepts only materials with an empty medium.
- Each `.where(mask, material)` prepends a case to a first-match list.
  The most recent mask has priority and the generated
  shader has one flat sequence of early returns. Any branch can require
  scattering. A spatial index belongs to a whole region, so a branch
  cannot specify one.
- A handwritten GLSL body goes straight into the function. The generator
  allows for scattering because it cannot read which fields the body sets.

Every object's material function is written out in full, even when two
objects have the same material. Nothing is shared: each object's block is
complete.

**Where light bends.** A region whose `ior` is an expression gets that
expression as a function of its own, `indexField_<name>(q)`. The tracer's
ray-bending march reads it through `indexFieldOf`, and the material sets its
`ior` to the same call, so the refraction at the wall and the bending inside
cannot disagree. Such a region is always marched, never intersected exactly:
the bending march finds the exit when `sdfOf(region, p)` reaches zero
([curved-light-scenegen.md](curved-light-scenegen.md)).

---

## 7 · Writing the scene

`expandObjects()` in [transforms.js](../js/scenegen/transforms.js) walks
the group tree in scene order. It gives each instance a unique name, resolves
`nestedIn` in the nearest enclosing name scope and appends the enclosing
transforms to each leaf. Groups contribute no extra regions. Repeated leaves
share their knob declarations and have independent IDs.

For each leaf, `writeObject` does the following.

1. Computes the inverse placement from world `p`. Undo the outermost group
   first, then the inner groups and chained object methods in reverse order.
   Subtract the initial `at` to get `relative`. Undo the initial `rotate` and
   `scale` to get `local`. Each scale contributes its smallest stretch to
   the distance multiplier. A custom bound includes the initial rotation
   and scale already, so only chained and group scales affect its multiplier.
2. writes `sdf_<name>`, by starting a function with `vec3 q = <local>;` and
   asking the shape for `dist`.
3. writes a separate march function for a clipped sheet.
4. writes `bound_<name>`: the `bound:` written in the scene, with `q` as
   `relative`, or the shape's own, with `q` as `local`.
5. returns the regions, bound status, lookup code and march step.

`writeTraced` emits exact hits and direct normals for lamps and scenery.
`writeLights` receives only the lamps. An illuminated room panel shares
the far crossing of the room. Lamps are traced first and win ties, so the
panel supplies the material and normal there.

A shape with several regions goes through `writeSeveral`, which writes the
one function with an `out float` each, and the single-region functions.

Then the material function of each region is written. A body that names `q`,
or something the shape says about the point (`faceData`), is given it:

```glsl
Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(10.0, 6.0, 10.0));
    if(faceData == ROOM_FLOOR){
```

This is found by looking for the word in the text. It follows from letting a
material's value be a piece of text with an implied `q`.

A material's `q` is the object's own point, not one moved by `.repeat()` or
`.radial()`. What the shape says about a point (`cellData`) *is* asked at the
moved point, so each copy answers for itself.

When both faces of a sheet produce the same material code, the generator
writes it once. Otherwise it uses `front` to select the face.

Last come the lists and the scene functions of §2.

Generated knobs use `ptKnob_` plus the settings key as their uniform name. The panel and saved settings retain the key.

`emit()` also returns what the harness needs beside the GLSL: the knob
declarations, orbit target, sky and marching numbers.
In `createScene.js`, `prepareKnobs()` applies saved values once. The panel
and `buildShaders()` both use those controls.

---

## 8 · Catching a mistake

A mistake is caught by whichever part is first to know of it:

| when | what | where |
|---|---|---|
| when something is called | a key or option it does not have, a value missing or of the wrong kind | the function called, through `take()` |
| when the scene is put together | two things with one name, a nested object in the wrong place | `collect()` in `declare.js` and `checkScene()` in `emit.js` |

`check.js` holds three helpers and imports nothing. `fail(message)` is the
one way a mistake is reported. `take(where, given, defaults)` refuses an
unknown key, refuses a missing `REQUIRED` one and fills in the rest, so what
a function accepts is written once, at its top. `nameOK(kind, name)` passes
a plain word that the generated code does not use for itself.

Every message has one form: where, what is wrong, what to write. The first
kind is thrown at the call, so the error points at the line of the scene
file.

What is checked is what would otherwise give a wrong picture, or nothing at
all, with no message. Not checked, on purpose: a shell too thin for the
tracer to resolve. The limit depends on each scene's marching numbers, so a
fixed one would refuse a shell that is fine, and one too thin shows in the
picture. Anything wrong inside GLSL a scene wrote is left to the GLSL
compiler, whose error shows in the same box on the page.

A saved knob value that no longer fits (it names no knob, or is the wrong
kind for its knob) is warned about and not refused: a scene must still run
after a knob is renamed.

---

## 9 · Decisions, each with its reason

Settled with the owner. Do not reopen one without saying what it was for.

1. **A shape writes its own GLSL; a method is a function from shape to
   shape.** The design before had each modifier describe itself on a fixed
   form, and two routines build the GLSL from the forms. Every feature was
   written three times, and eleven modifiers averaged 29 lines each to wrap a
   one-line call.
2. **The order of methods is the order things happen** (§4.1). *Rejected:*
   having each shape hand back the repeated point so that `carve` could read
   it from outside. That keeps the old rule alive, makes both orders mean the
   same thing, and has no answer when two shapes are blended.
3. **One way to write a shape**: methods, read left to right. One way to
   change a material: methods.
4. **A shape with several regions is one GLSL function with an `out float`
   each.** *What this replaced:* a `group`, whose GLSL body was typed into
   the scene file with names it did not declare. It could not take
   parameters, so a glass with its drink could not be used twice.
5. **GLSL is written as whole functions in `.glsl` files**, in the library
   or beside the scene. The GLSL inside a scene file is short expressions.
6. **SDF subjects share a normal estimator** (§2.1). Traced environments
   provide their own normals.
7. **Numbers are written where they are used.** The design before turned
   every number into a named constant (`MESA_CLIP_NORMAL`) so the output
   looked hand-written, and needed machinery to name and number them.
8. **Functions are one line for each step, with numbered names.** No rules
   that tidy a function after it is written.
9. **The file is ordered object by object.**
10. **Bounds are derived, for turned and scaled objects too.** A `bound:`
    written in the scene still replaces the derived one.
11. **A clip keeps the tighter of the two bounds.** Before, it threw the
    shape's own bound away.
12. **Every object's block is complete: materials are not shared.** Measured
    first: 19 of 221 material functions across the scenes repeat another,
    about 115 lines in all. The repeats are harmless, and no sharing rule is
    simpler than any sharing rule.
13. **Every scene gets the same GLSL library.** Its include order defines
    which functions can call each other. A local shape can call any of them.
14. **Each scene collects the knobs and fields it uses.** A shape keeps
    references to the declarations in its arguments, even when it turns
    the arguments into GLSL strings. Fields and material bodies do the
    same. `scene()` follows these references and template interpolations,
    orders declarations by creation time and checks for duplicate names.
    A shared shape brings its controls into every scene that uses it.
15. **Nesting is declared** (`nestedIn:`), never worked out.
16. **Bounds never appear in `sdfAll`** (§2.2), and **a sheet's sdf stays
    signed** (§2.4).
17. **A formula is plain float GLSL, translated by a small translator**
    ([varieties.md](varieties.md)).

Open:

- **A blended shape has no "which part" answer.** With two shapes there is no
  single one to ask, so a material on a `.union()` cannot read shape data.
- **`.modify(expr)`** puts the real variable names into the text of the
  expression in place of `d` and `q`. It is the one place the generator
  edits text a scene wrote.
- **The lists** are chains of `if`. A `switch` would read as well.
- **Sheets with one face.** A Möbius band has no consistent front. Nothing
  has needed it yet.

---

## 10 · Testing

```
npm run gen -- --checks       small scenes, each built to hit one thing
npm run gen -- --equations    every formula's translation against its original
npm run render-diff -- --geometry  sample generated geometry in WebGL
npm run render-diff -- --bake      save local images before a change
npm run render-diff                compare scenes with local references
npm run render-diff -- --energy    lossless objects under a white sky
```

`render-tests/scenegen/checks.mjs` checks scene construction, shared controls,
saved values and the transport options passed to the tracer.

A change can be the same mathematics and not render the same bytes: the GPU's
compiler rounds rearranged arithmetic differently. How to tell that from a
real change is in the header of `scripts/render-diff.mjs`.
