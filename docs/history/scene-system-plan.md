> **A record, not a guide.** The plan and step-by-step record of the December 2026 rebuild of the
> scene generator, finished that month. How the result works: [../generator.md](../generator.md).
> Paths in it are as they were then; `docs/scene-system-prototype/` was deleted at the end.

# The scene system rebuild: plan

*Written 10 December 2026. Status: FINISHED, on branch `scene-rebuild`.
Steps 1 to 6 and 8 to 10 of §10 are done; step 7 was dropped (decision 13).
The tested prototype is saved in `docs/scene-system-prototype/`. This file is
meant to be enough on its own: someone who has not seen the conversation that
produced it should be able to carry the work out from here.*

---

## 1 · What this is

The scene generator (`js/scenegen/`) is being rebuilt, and every scene file
rewritten to a new, simpler form. The goal the owner set: **a clean, simple,
beautiful system.** Existing scene files are not to be protected; old choices
are free to change.

What stays as it is:

- the tracer's model: a scene is an ordered list of objects, inner to outer;
  an object is one region of space given by a signed sdf; at a hit the tracer
  works out which object it is on and what is on the other side
  (`glsl/tracer/trace/hit.glsl`, `docs/scene-system.md`)
- the shape library (`glsl/shapes/`) and its form: plain functions of a local
  point and some numbers
- materials as sets of values over one material model, knobs, fields, sheets,
  the sky, the presets, the render tests and the energy test

What changes:

- how a scene file is written (§3)
- what the generated GLSL looks like (§5)
- two jobs move from the generated scene into the tracer (§6)
- the inside of the generator (§7) and the equation translator (§8)

### Why

Measured, lines of code with comments and blanks left out:

| part | lines |
|---|---|
| the generator, `js/scenegen/` | 3,042 |
| of which the equation translator and `variety()` | 1,294 |
| the tracer, `glsl/tracer/` | 1,262 |
| all 49 `scene.js` files together | 1,767 |

The generator is the largest thing in the project. Three causes were found:

1. **Every shape feature is written three times.** A modifier (`carve`,
   `clip`, ...) first writes a note about itself; `plan.js` asks each note to
   describe itself on a fixed form (does it move the point or change the
   distance, which point does it read, what does it do to the bound); two
   routines (`chainBody`, `chainBoundExpr`) then build the GLSL from the forms.
   The eleven modifiers average 29 lines each to wrap a one-line GLSL call.
2. **It works to make its output look hand-written**: every number becomes a
   named constant (`MESA_CLIP_NORMAL`), and there are rules to tidy each
   function.
3. **The equation translator is a second compiler**, 1,124 lines, of which
   330 are a JS interpreter used only by a test script.

The design also could not say some things: two shapes blended into one, a part
placed inside a shape, a fitted bound on a rotated object, a one-off shape kept
with its scene, or a glass-and-liquid object used more than once.

---

## 2 · Decisions, each with its reason

These were settled with the owner. Do not reopen one without saying what it
was for.

1. **A shape writes its own GLSL; a modifier is a function from shape to
   shape.** No notes, no form, no assembling routine. This removes cause 1.
   Tested (§9).

2. **Nesting means what it says.** `box.carve().radial()` carves one box and
   then repeats it, so every copy is identical. `box.radial().carve()` repeats
   it and then carves the whole column. *What this replaces:* the old rules
   "a repeat must sit inside a carve" and "carve reads the repeated point,
   clip reads the unrepeated one". Those rules existed because a flat list
   cannot say which step is inside which. *Rejected:* another proposal had
   each shape hand back the repeated point (`pt`) so `carve` could read it
   from outside. That keeps the old rule alive, makes both orders mean the
   same thing, and has no answer when two shapes are blended.

3. **Everything done to a shape is a method on it, read left to right.**
   One way to write a shape, not two. The old nested-call form
   (`clip(carve(lib.sphere()))`) is removed.

4. **A shape with several regions is one GLSL function with one `out float`
   per region.** One call computes all regions. *What this replaces:* `group`,
   with its GLSL body typed into the scene file, its `consts:` block and
   `uses:`. The group was built so that one evaluation feeds several regions;
   that is kept exactly. What goes is the anonymous body with implicit names
   (`q`, the regions as out-parameters), which could not take parameters, so
   a glass-and-liquid object could not be used twice or put in a preset.

5. **GLSL is always written as whole functions in real `.glsl` files**, in the
   library or beside the scene. The only GLSL inside a scene file is short
   expressions (a colour that depends on the point).

6. **Normals and medium are computed by the tracer.** The per-object normal
   was the same four-tap code copied once per object; the medium is the
   interior of the object's material. Moving the medium changes no pixel.
   Moving the normal is the same mathematics but reshuffles the noise (§9).

7. **Numbers are written where they are used.** Only an object's position
   keeps a name (`MESA_P`), because it is used in several places. This
   removes the named-constant machinery (cause 2).

8. **The generated functions are one line per step with numbered locals**
   (`d`, `d2`, `q`, `q2`). No tidying rules. A prettier form was shown in
   another proposal as a mock-up; producing it needs exactly the rules that
   are being removed.

9. **The generated file is ordered object by object**: each object's
   position, sdf, bound and material together.

10. **Bounds are derived, including for rotated and scaled objects**, in the
    object's own frame. A `bound:` written in the scene still overrides.
    This closes a ROADMAP item.

11. **Clipping keeps the tighter of the shape's own bound and the cutter's.**
    Today a clip throws the shape's bound away (`docs/shape-modifiers.md`
    §10.5.6 lists this as an improvement not taken).

12. **The equation translator becomes a small one that reads the existing
    GLSL formula files.** Formulas stay as plain float GLSL in
    `glsl/shapes/varieties/`. *Rejected:* moving formulas into JS strings in
    a third notation. **`chebyshev.glsl` is deleted**: it is the only file
    needing loops, an integer parameter and a shared helper. **No
    finite-difference gradient**: dual numbers are exact and already there.

13. **Every object's block is complete: materials are not shared.** An
    earlier version of this plan had objects with the same material share one
    material function. Dropped on 10 December 2026, by the owner: "every
    item's block is complete is a clear rule". Measured first: 19 of the 221
    material functions across the scenes are exact repeats of another (10 of
    them in `primitives`), about 115 generated lines in all. The repeats are
    harmless, and no sharing rule is simpler than any sharing rule.

14. **`at` defaults to the origin; `scale` may be one number.**

15. **A scene's library files are found by looking at its GLSL** for names
    the library defines. No `uses:`.

16. **Knobs keep their shared list** (`knob()` adds to it, `scene()` empties
    it). Collecting knobs by walking the scene was considered and dropped: in
    the new design values sit inside functions and cannot be walked.

17. **Error messages are a short chosen list** (§7.4). Everything else is
    left to the GLSL compiler, whose errors already show on screen.

---

## 3 · A scene file

```js
import {scene, object, lib, shapes, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, gloss} from '../../../js/presets/index.js';
import bottleSource from './filledBottle.glsl?raw';

const {filledBottle} = shapes(bottleSource);     // the shapes in a file kept beside the scene
const bite = knob('bite', {label: 'Bite', min: 0.02, max: 0.4, value: 0.15});

const bottle = (name, at, size, liquidColour) => object(name, {
    at,
    shape: filledBottle(size),
    materials: {
        glass:  glass({absorb: [0.15, 0.03, 0.04], ior: 1.5}),
        liquid: glass({absorb: liquidColour, ior: 1.3}),
    },
});

export default scene({
    objects: [
        object('mesa', {
            at: [-4, 1.9, -1.5],
            shape: lib.sphere({radius: 1.9})
                .carve({erosion: 0.85, blend: bite})
                .clip(lib.plane({normal: [0, 1, 0]}), {at: [0, 0.9, 0], blend: 0.05}),
            material: gloss({diffuse: [0.52, 0.47, 0.4], gloss: 0.02, roughness: 0.55}),
        }),
        bottle('gin',     [2, 0.48, 1], {baseRadius: 1.25, baseHeight: 1.5, fill: 0.6}, [0.1, 0.05, 0.0]),
        bottle('campari', [3, 2.4, -6], {baseRadius: 1.0,  baseHeight: 3.5, fill: 0.5}, [0.5, 2.5, 1.5]),
        sphereLight({at: [-7, 3, 2], radius: 0.75, power: 200}),
        room({center: [-5.75, 6.5, -5], half: [14.25, 7.5, 15]}),
    ],
});
```

### The rules

1. **A shape comes from one of three places**, all in the same form:
   `lib.name({...})` (a GLSL file in the library), `shapes(source).name({...})`
   (a GLSL file beside the scene), `variety(...)` (an equation). A variety's
   formula comes from the same three kinds of place: `varieties.name` (the
   library), `formulas(source).name` (a file beside the scene), or the
   equation written in place as text. Its options are one object:
   `variety(formula, {scale, view, params})`.

2. **Methods on a shape**, each returning a new shape:

   | kind | methods | was |
   |---|---|---|
   | move the point | `.repeat({spacing, limit})` `.mirror(axes)` `.radial(n, {axis})` `.placed({at, rotate, scale})` | `repLim` `mirror` `radial` (new) |
   | change the distance | `.round(r)` `.shell({thickness})` `.carve({...})` `.accrete({...})` `.displace({by, amp})` `.modify(expr, {grow})` | same names; `modifier` |
   | combine with another shape | `.union(other, {blend})` `.clip(other, {at, blend})` `.subtract(other, {at, blend})` | (new) `clip` `subtract` |

   The exact argument forms are settled in step 3 of §10. `.placed` is the
   same placement code an object uses for its own `at:`/`rotate:`/`scale:`.

3. **An object** is a name, a place (`at`, optional `rotate`, `scale`), a
   shape and a material. Optional: `bound:` (a GLSL expression of the
   placement-local point `q`), `nestedIn:`. A **sheet** is the same with
   `front:` and `back:` in place of `material:`.

4. **An object whose shape has several regions** takes `materials:`, one per
   region. Its regions are named `<object>_<region>` (`gin_glass`,
   `gin_liquid`). The order of the `out` parameters is the order of the
   regions, inner to outer, as everywhere else. Such a shape takes no
   modifiers; it is placed by its object.

5. **A material is changed by a method**, as a shape is, each returning a new
   material: `.withSurface({...})`, `.withInterior({...})`, `.named(name)`.
   `subsurface({...}).withSurface({roughness: 0.45}).named('wax')`. A chain
   starts from `material({surf, interior})` or a named material. `choose()`
   stays a function: it takes several materials and none is the one being
   changed. `.withSurface` on a `choose()` changes every branch.

6. **Knobs, fields, the sky, marching numbers, fog** are written as
   today (`docs/scene-authoring.md` §6, §7, §9).

---

## 4 · Writing a shape in GLSL

A shape file is plain GLSL, in the library (`glsl/shapes/`) or beside a scene.
`p` is in the shape's own coordinates.

```glsl
// one region
float gemDistance(vec3 p, float size){ ... }

// optional: something cheaper that never overestimates the distance
float gemBound(vec3 p, float size){ ... }

// optional: an exact ray intersection, in world coordinates
float sphereTrace(Vector tv, vec3 centre, float radius){ ... }

// optional: something a material may ask about the point (which face, which cell)
int roomFaceData(vec3 q, vec3 halfSize){ ... }

// several regions: one call computes them all
void filledBottleDistance(vec3 p, float baseRadius, float baseHeight, float fill,
                          out float glass, out float liquid){
    glass  = bottleDistance(p, baseRadius, baseHeight);
    liquid = max(bottleCavity(p, baseRadius, baseHeight), p.y - baseHeight*fill);
}
```

The first four forms are today's (`docs/shape-library.md` §3). The last is
new: before, a shape with several outputs returned one and named the rest
with a `//@shape stem -> a, b` comment, and could only be called from a
group's body. The `//@shape` comment is gone; the names are read from the
`out` parameters.

A file may hold several shapes: every `<name>Distance(vec3 p, ...)` in it is
one, and `<name>Bound`, `<name>Trace`, `<name>...Data` belong to the shape
whose name they start with. Any other function is a helper (so
`varietyDistance(vec4 data, ...)`, whose first parameter is not a point, is
one, and the `//@noshape` comment is gone too). That is how `bottle.glsl`
offers both `bottle` and `filledBottle`.

---

## 5 · The generated GLSL

One block per object, then the lists, then the scene functions. Real output
of the prototype for one object of `scenes/chain`:

```glsl
//--- mesa --------------------------------------------------------------

const vec3 MESA_P = vec3(-4.0, 1.9, -1.5);

float sdf_mesa(vec3 p){
    vec3 q = p - MESA_P;
    float d = sphereDistance(q, 1.9);
    float d2 = opCarveFbm(q, d, 6, erosion, 0.5, bite, 0.0);
    vec3 q2 = q - vec3(0.0, 0.9, 0.0);
    return smax(d2, planeDistance(q2, vec3(0.0, 1.0, 0.0)), 0.05);
}

float bound_mesa(vec3 p){ ... }

Material material_mesa(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.52, 0.47, 0.4);
    m.surf.roughness = 0.55;
    m.surf.gloss = 0.02;
    return m;
}
```

and at the end of every scene:

```glsl
void     sdfAll(vec3 p)            // every region's distance into gSDF[]
float    sdfOf(int id, vec3 p)     // one region's distance (the tracer's normal uses it)
bool     isSheet(int id)
Material materialOf(int id, vec3 p, inout Vector n, bool front)
float    sdf_Scene(Vector tv)      // what the ray marches: marched objects, behind their bounds
float    trace_Scene(Vector tv)    // exact intersections
int      numLights();  void lightSphere(int i, out vec3 c, out float r)
// only when needed: insideOf, isMedium, indexFieldOf, ambientMedium
```

---

## 6 · The change to the tracer

`glsl/tracer/trace/hit.glsl` gains two functions, placed before `regionAt`,
and the scene no longer supplies `normalOf`, `mediumOf`, `normal_<name>` or
`medium_<name>`:

```glsl
const float NRM_E = 0.0002;

Vector normalOf( int id, vec3 p ){
    vec2 k = vec2(1.0,-1.0)*0.5773;
    return Vector(p, normalize( k.xyy*sdfOf(id, p + k.xyy*NRM_E) + k.yyx*sdfOf(id, p + k.yyx*NRM_E)
                              + k.yxy*sdfOf(id, p + k.yxy*NRM_E) + k.xxx*sdfOf(id, p + k.xxx*NRM_E) ));
}

Medium mediumOf( int id, vec3 p ){
    if(id == ID_NONE){
#ifdef SCENE_AMBIENT_MEDIUM
        return ambientMedium();
#else
        return defaultMedium();
#endif
    }
    Vector n = Vector(p, vec3(0.));
    return materialOf(id, p, n, true).interior;
}
```

One known difference in meaning: an opaque material that sets an index
(`plastic`) used to report plain air when it was the far side of another
object's surface; now it reports its own interior. Nothing in the 49 scenes or
the energy cases reaches that case, and it is not physical either way.

`rays/frame.glsl` (the `Frame` struct) is compiled into every shader and
called by nothing. It is left alone by this plan. Its scale is uniform and
the generator's is per-axis, so it is not a drop-in for placement.

---

## 7 · The generator

### 7.1 Files

| file | job |
|---|---|
| `check.js` | `fail`, `take`, `nameOK`: catching a mistake in a scene file (§7.4) |
| `glsl.js` | the `` glsl`...` `` tag; `lit(type, value)`, the one rule for a value as GLSL text; positions; indenting |
| `declare.js` | `knob()` and `field()`: what a scene declares by name, kept in one list until `scene()` collects it |
| `catalogue.js` | reads shape files and makes `lib.<name>`; `shapes(source)` for a file beside a scene |
| `shapes.js` | what a shape is, and every method on it |
| `variety.js` | `variety()`, `varieties`, `formulas(source)`: a shape from an equation |
| `equations.js` | an equation as GLSL that gives its value and gradient (§8) |
| `materials.js` | what a material is, its methods, `choose()`, and how each writes itself |
| `emit.js` | `object`, `sheet`, `scene`, and writing the scene |
| `index.js` | no code: what a scene file imports |

`emit.js` must not import `catalogue.js`, `shapes.js` or `variety.js`: it
only ever sees shapes through the interface below. It sees a material the
same way, through four things: `write(index)` (the body of its GLSL
function), `scatters`, `index` (its index of refraction when that is an
expression, which is what makes light bend inside) and `emits`. A material
made of fields, a `choose()` and a body written as `` glsl`...` `` each
answer those four themselves.

What a shape may ask of the object it is being written for (`b.owner`):
`name`; `once(key, make)`; `fresh(stem)`, a function name no other function
of the object has (`data_rock`, then `data_rock2`); `define(text)`, GLSL in
front of the object's sdf; `function({name, text, from, shared})`, a GLSL
function several objects may want, written once: ahead of every object when
`shared`, else in front of the first object that asks. Two different texts
under one name are refused there. Only `variety.js` uses the last three.

### 7.2 What a shape is

A shape is an object with these entries. `b` is the GLSL function being
written and `p` is the *name* of a `vec3` variable in it.
`b.let(type, expr)` adds one line and returns the new variable's name.

| entry | meaning |
|---|---|
| `dist(b, p)` | text of the signed distance at `p` |
| `bound(b, p)` | text of something cheaper that never overestimates it, or `null` |
| `stop(b, p)` | for a sheet: where a ray stops; default is `abs(dist)`. A clip keeps its cut sharp here |
| `data` | what a material may ask the shape (`faceData`, ...), each with `call(q)` |
| `trace(P)` | text of an exact intersection; only a bare library shape has it |
| `uses` | the library files it calls |

A modifier is a few lines. From the prototype:

```js
//moves the point: the shape inside is asked at a new point
function fold(s, f){
    const at = (fn) => (b, p) => fn(b, b.let('vec3', f(p)));
    const data = (s.data ?? []).map(d => ({...d, call: (q) => d.call(f(q))}));
    return {uses: s.uses, dist: at(s.dist), bound: s.bound && at(s.bound), stop: s.stop && at(s.stop), data};
}
export const repLim = (s, {spacing, limit}) =>
    fold(s, p => `opRepLim(${p}, ${F(spacing)}, ${lit('vec3', limit)})`);

//changes the distance: the shape inside is asked first, then its answer is used
export const round = (s, {r}) => field(s, (b, p, d) => `${d} - ${F(r)}`, F(r));
```

The bound rules, each one line in its modifier:

| modifier | bound |
|---|---|
| carve, subtract | the inner shape's bound (the result lies inside it) |
| round, shell, accrete, displace | the inner bound pushed out by how far the surface can move |
| clip | the tighter of the inner bound and the cutter's (a blended clip lies inside the sharp one, so the blend needs no allowance) |
| union | the nearer of the two bounds, less a quarter of the blend |
| repeat, mirror, radial, placed | the inner bound, asked at the moved point |

`outer(s) = s.bound ?? s.dist` is the bound of anything that lies inside `s`.

### 7.3 Writing the scene

One pass per object returns its GLSL (position, sdf, bound, trace, material)
and a few facts: is it marched or traced, has it a bound, is it a light, its
regions. One pass over those writes the id list and the functions of §5.

Routing, unchanged from today: an object is traced exactly only if its shape
is a bare library shape with a `Trace`, it is not rotated or scaled, and it is
not a curved-light region. A region whose material's `ior` is a GLSL
expression is a curved-light region and is always marched.

### 7.4 Catching a mistake in a scene file

Built in step 8. A mistake is caught by whichever part is first to know:

| when | what | where |
|---|---|---|
| when you call something | a key or option it does not have, a value missing or of the wrong kind | the function you called, through `take()` |
| a fact a shape carries | `exact` (false once displaced), `endless` (a variety not yet clipped) | set and read by the methods in `shapes.js`; `endless` is read by `emit.js` |
| when the scene is put together | two things with one name, a nested object in the wrong place | `checkScene()` in `emit.js` |

`js/scenegen/check.js` holds the three helpers and imports nothing:
`fail(message)`, the one way a mistake is reported; `take(where, given,
defaults)`, which refuses an unknown key, refuses a missing `REQUIRED` one
and fills in defaults, so that what a function accepts is written once, at
its top; and `nameOK(kind, name)`, a plain word that the generated code does
not use for itself.

Every message has one form: where, what is wrong, what to write. For the
first kind the error is thrown at the call, so it points at the line of the
scene file.

What is checked was chosen by trying 29 mistakes against the generator and
seeing what each did. Ten produced a wrong picture and no message at all
(a misspelled key such as `rotat:`, a misspelled option such as `blnd:`, a
knob named `d2`, round after displace, a nested object out of order, ...);
those were the ones that had to be caught. Not checked, on purpose: a shell
too thin for the tracer to resolve. The limit depends on each scene's
marching numbers, so a fixed one would wrongly refuse a fine shell, and a
too-thin shell shows in the picture.

Since step 9 every file reports through `fail()`, and everything that
takes named options reads them with `take()`: `knob()`, `field()`,
`material()`, `.withSurface()`, `variety()`, fog, and the named materials in
`js/presets/`, which import `take` for it. `catalogue.js` and `equations.js`
keep their own messages; `variety.js` adds which formula to the latter's.

A saved knob value (`settings.js`) that no longer fits is the one thing
warned about and not refused: a value naming no knob, or of the wrong kind
for its knob. The scene must still run after a knob is renamed.

---

## 8 · The equation translator

`docs/scene-system-prototype/dual.js`, 166 lines. It reads a formula written
as a plain float GLSL function with no loops or branches:

```glsl
float kummer(float x, float y, float z, float w, float muSqr){
    float x2 = x*x;
    ...
    return <expression>;
}
```

and writes the same function over dual numbers (`vec4`: value and the three
partial derivatives), using `tmul`, `tsqr`, `tdiv`, `tinv`, `tsqrt`, `tsin`,
`tcos`, `ttan`, `texp` from `glsl/tracer/math/dualNumbers.glsl`. It also
accepts one expression as a string (`'x^3 + y^3 - a*x*y*z'`). It exports the
same five functions `varieties.js` imports from `equations.js` today, so the
swap is one import line.

Allowed in a formula: `float a = ...;`, `a = ...;`, `return ...;`, the
operators `+ - * /`, brackets, and `sqrt sin cos tan exp`. That covers all 41
formulas left in `glsl/shapes/varieties/` once `chebyshev.glsl` is deleted,
and the tangle in `scenes/variety-tangle`.

`scenes/variety-pencil` uses a Chmutov surface written with a loop. It becomes
the plain equation `8*x^4 - 8*x^2 + 8*y^4 - 8*y^2 + 8*z^4 - 8*z^2 + 4`.

The test for it is `docs/scene-system-prototype/check_dual.mjs`
(`node docs/scene-system-prototype/check_dual.mjs`). For every formula it
translates it, runs the translated GLSL text with GLSL's own rules for `vec4`
arithmetic, and compares value and gradient with the original float formula
at 200 random points. It replaces the JS interpreter and the checker inside
`equations.js`.

---

## 9 · What has been tested, and the results

All of this was done in a copy of the repo, never in the repo itself
(method: §11). Machine: Apple M5, Chrome 158.

| test | result |
|---|---|
| unmodified copy against the tracked references | 49 of 49 identical |
| medium folded into the material, read by the tracer | 49 of 49 identical; energy test 24 of 24 |
| normals computed by the tracer | 3 identical, 29 rounding, 17 changed |
| the same, at 1024 frames, against re-seeding the unmodified tracer | 8 of 9 changed scenes checked differ less than a re-seed does (0.02–0.20 against 0.26–0.97 on the script's structure figure); brightness within 0.1%. `hyperbolicHoneycomb` (0.35) got no noise figure |
| object-by-object order | identical, after moving the curved-light lists below the objects (4 scenes failed to compile before that) |
| speed, 6 scenes at 1920×1440 | no slowdown in one run |
| the new core (`core.js`) on all scenes | 49 of 49 identical to the tracer-normals version; energy 24 of 24 |
| the old generator's edge cases, old generator against new core, same scene files | identical (`test-scenes/zEdgeA`, `zEdgeB`; a third with two Chebyshev varieties and a scattering core nested in glass also matched and was then dropped with Chebyshev) |
| things the old design cannot do (`test-scenes/zNew`) | rendered and looked at: a sphere blended into a tilted box; carve-then-repeat beside repeat-then-carve; a tilted, stretched, carved box with a derived bound; a grid of beads each cut flat |
| derived bound on the tilted object, on against off, 1024 frames | rounding only (0.54% of pixels) |
| a glass-and-liquid object as a shape function, `negroniForOne` | identical (done on the old generator, with a return value plus `out` parameters) |
| the small equation translator, all 42 formulas | value and gradient agree at 8,400 points; worst relative error 2.1e-8 |
| the five variety scenes on the small translator | 1 identical, 4 rounding (under 0.5% of pixels) |

Sizes measured: the new core is 382 lines of code against 1,255 for the four
files it replaces (`plan.js`, `emitter.js`, `combinators.js`, `nodes.js`); the
small translator is 166 against 1,124. The new core has almost no error
checking (2 checks against 82), so the real figure will be higher. The files
it still uses untouched (`catalogue.js`, `materials.js`, `knobs.js`,
`fields.js`, `glslTag.js`, `fmt.js`) are about 490 lines and have not been
examined for shrinking.

**One bug the tests found.** `polytope4d` asks its shape whether a vertex or
an edge was hit, and the modifiers were not passing that through. Fixed by
passing `data` through every modifier; after a repeat it is read at the
repeated point, so each copy answers for itself.

### What the prototype is, and is not

`core.js` is written for the **old** scene syntax: free functions
(`clip(carve(...))`), `group` with a GLSL body, named constants gone. It does
not yet have: chaining, shapes with `out` regions, `shape(source)`, shared
materials, the tighter clip bound, one placement code (it has two copies:
`placement()` for objects and `placed()` for parts), or the errors of §7.4.
Its fitted bound for rotated objects is behind a switch (`boundPlaced`),
off by default. `chain`'s pillar had to be written `radial(carve(box))` to
keep its meaning.

---

## 10 · The steps

Work on a new branch off `material-cleanup`. Commit only when the owner says.
Each step leaves the project working. After each, run the ten scenes of §11
and the energy test; run all scenes once, at the end.

**1 · The tracer takes over normals and medium.**
Add the two functions of §6 to `hit.glsl`. In today's `emitter.js`: drop the
normals section and `normalOf`, add `sdfOf`, drop `medium_<name>` and
`mediumOf`, write a material's interior fields inside `material_<name>`.
Update `glsl/tracer/readme.md` and the header of `hit.glsl`.
*Check:* medium alone changes nothing; with normals, the picture is the same
and the noise moves. Rebake the reference images here, once.
**DONE, 10 December 2026.** Changed: `glsl/tracer/trace/hit.glsl`,
`glsl/tracer/readme.md`, `js/scenegen/emitter.js`, a comment in
`js/scenegen/materials.js`, two expectations in
`render-tests/scenegen/checks.mjs`. The ten scenes came back with the same
figures as the trial (for example `glassball` 0.33% of pixels, `chain` 3.7%);
the energy test passed 24 of 24; the generator's own checks pass. All 49
reference images were rebaked and are byte-for-byte the images the trial
produced. The order of the generated file is still kind by kind; object by
object arrives with the new core in step 2.

**2 · Swap in the new core, old syntax.**
Bring `core.js` in, split into `shapes.js` and `emit.js`. Remove `plan.js`,
`emitter.js`, `combinators.js`, `nodes.js`. Write `chain`'s pillar as
carve-then-radial.
*Check:* every one of the ten scenes identical to step 1. This is the exact
check for the big change; keep it exact.
**DONE, 10 December 2026.** New: `js/scenegen/shapes.js` (what a shape is,
`lib`, `variety`, every modifier, plus `union` and `placed`) and
`js/scenegen/emit.js` (`object`, `sheet`, `group`, `scene`, `emit`). Value
formatting (`lit`, `F`, `vec`) went into `glslTag.js`. Removed: `plan.js`,
`emitter.js`, `combinators.js`, `nodes.js`. `emit.js` imports neither the
catalogue nor the shapes: a shape that needs something written beside the
object (a variety's gradient code) asks through `b.owner` (`define`, `share`,
`once`). The ten scenes and sixteen more chosen for mechanisms outside the
ten (fog, a black hole, four more varieties, `cubic`, `beer`, the Kleinian
scenes, `hdrSky`, `negroniForOne`, `materialFields`, `cubeGrid`, `gem`,
`poincareMarble`) are all identical to step 1; the energy test passes 24 of
24. The generator went from 3,042 lines of code to 2,186.
**Known and left for later steps:** `node scripts/gen.mjs --checks` now fails
18 cases, because that file tests the old output text and the old error
messages (steps 8 and 10). The fitted bound for a rotated object is not
switched on yet, and placement code exists twice (step 4).

**3 · Chaining; rewrite the scenes.**
Make a shape carry its methods. Settle the argument forms of §3. Remove the
free functions. Rewrite every scene's shapes in the chained form.
*Check:* identical to step 2. It is a change of spelling only.
**DONE, 10 December 2026.** `shapes.js` is now one `Shape` class whose
methods are the whole list of what can be done to a shape; `lib.<name>()`
and `variety()` return one. The free functions are gone from `index.js`.
Forms as settled: `.repeat({spacing, limit})`, `.mirror('xz')`,
`.radial(n, {axis})`, `.placed({at, rotate, scale})`, `.round(r)`,
`.shell(t)` or `.shell({inward, outward})`, `.carve({...})`,
`.accrete({...})`, `.displace(field, amp)`, `.modify(expr, {grow})`,
`.union(other, {blend})`, `.clip(other, {at, blend})`,
`.subtract(other, {at, blend})`. The rule: what the method is about goes
first as a plain value, everything optional in braces after. 24 shape
expressions in 13 scenes were rewritten (no preset or energy case used a
modifier). The ten scenes and every rewritten scene are identical to step 2.
`render-tests/scenegen/checks.mjs` still imports the removed functions, so
`gen.mjs --checks` no longer loads at all until it is rewritten (step 10).

**4 · One placement code; fitted bounds; tighter clip.**
One function places both an object and a part. Derive the bound in the
object's frame always. Clip keeps the tighter bound. Add the two defaults
(`at` at the origin, `scale` as one number).
*Check:* differences are float rounding only (the rays march differently but
land in the same places); look at `chain` and `transform` by eye.
**DONE, 10 December 2026.**
- *One placement code:* `localPoint()` and `smallestScale()` in `glslTag.js`,
  used by an object's own placement (`emit.js`) and by `.placed()`
  (`shapes.js`). `at` may be left out; `scale` may be one number. An object
  at the origin gets no position constant. 21 scenes identical.
- *Fitted bounds:* a rotated or scaled object's bound is the shape's own,
  asked in the object's frame. Two scenes have one: `gem`, `kleinBottle`.
  Against no bound, at matched frame counts, they differ far less than a
  re-seed does: `gem` 0.07 against 0.49 (256 frames; at 1024 the script finds
  `gem` not repeatable), `kleinBottle` 0.04 against 0.71 (1024 frames).
- *Tighter clip:* a clip of a shape that has a bound keeps
  `max(its bound, the cutter's)`. Only `chain` is affected
  (the mesa and the husk): 0.02 against a floor of 0.56 at 1024 frames.
- *Speed*, old and new timed alternately, 120 frames: `chain` at 1280×960
  21.2, 21.4, 21.2 s before and 13.7, 13.8 s after; `gem` and `kleinBottle`
  at 3840×2880 unchanged within 2%. So the clip bound is a real gain and the
  fitted bound on those two shapes is neutral.
- `chain` and `transform` were rendered at 800×600 and looked at: whole, no
  holes. The reference images were rebaked; the energy test passes.
- *A caution about timing on this machine:* single readings of the same code
  ranged widely (chain's old bound gave 19 s once and 41 s twice at
  1920×1440), and three heavy runs drew a black canvas. Time old and new
  alternately, several times, and at a size where both draw.
- *The blend allowance on a clip's bound is removed.* The old rule shrank
  the cutter's bound by the whole blend, on the stated ground that a smooth
  clip bulges outward. It does not: over two million random samples of the
  real formulas, `smax(a, b, k) - max(a, b)` lies in `[0, k/4]`, so a blended
  clip lies inside the sharp one (the same holds for a blended subtract).
  What does bulge outward, by up to a quarter of the blend, is a blended
  UNION: `opSmoothUnion - min` lies in `[-k/4, 0]`. That is the bulge seen
  where a bottle's neck joins its base, and `bottleBound` already allows
  for it. With the allowance gone the six scenes with a blended clip differ
  by rounding (five) or by noise (`variety-barth`, 2.3% of pixels, structure
  0.01); `variety-barth` and `variety-tangle` were rendered at 800×600 and
  the cut edges looked at: clean. Their references were rebaked.

**5 · Shapes with several regions; shape files beside a scene.**
`catalogue.js` reads `void <stem>Distance(..., out float a, out float b)` and
offers `shape(source)`. `object` takes `materials:`; regions are named from
the object. Find a scene's library files by its GLSL. Rewrite the scenes that
use `group` (`beer`, `bottleLiquid`, `cocktail`, `cubic`, `cubicPlane`,
`cubicSurface`, `negroniForOne`, `proto`) with a shape file each, or a shared
one in the library where it earns a place (a filled bottle, a filled glass).
Remove `group`, `consts:`, `uses:` and the `//@shape` comment.
*Check:* identical or rounding per scene.
**DONE, 10 December 2026.**
- `catalogue.js` was rewritten (121 lines of code, from 173): it reads every
  `<name>Distance(vec3 p, ...)` in a file, so a file may hold several
  shapes; a `void` one with `out float` parameters is a shape with regions.
  `shapes(source)` gives the shapes of a file beside a scene, by name
  (`const {tumbler} = shapes(source)`), and brings the library files that
  source calls: a file is recognised by a name it defines that starts with
  its own name or one of its shapes' (`bottleCavity`, `lineDistance`).
  Only a scene's shape files are searched this way, not its `glsl:` blocks.
- A shape with regions has `regions` and `fill(b, p, into)`; `emit.js`
  writes `void sdf_<object>(p, out ...)`, one function for each region for
  its normal, and the bound. Regions are `<object>_<region>`. Such a shape
  refuses every method. `group`, `consts:`, `uses:` are gone.
- The library gained `filledBottle`, `filledCocktailGlass`, `filledPint`
  (regions `glass`, `liquid`), each beside the vessel it fills.
  `cocktailGlass` alone is now an ordinary shape (the empty glass).
- The eight scenes: `cocktail`, `bottleLiquid`, `negroniForOne` (one bottle
  shape called three times), `beer` use the library shapes; `proto` has
  `tumbler.glsl`; `cubicSurface` has `cubicFigure.glsl`, `cubicPlane` has
  `blowUpDiagram.glsl`, `cubic` has `cubicPiece.glsl` with both. Each cubic
  scene also has `dataTypes.glsl`, the structs its machine-written data
  needs, pasted in before the data. The scene files went from 986 lines to
  511.
- Seven are pixel-identical. `cubic` differs by rounding (1.5% of pixels):
  its GLSL is the same arithmetic one function call deeper, and with its
  bound written back in the scene the difference stayed, so it is the
  compiler and not the bound. Its reference was rebaked. Energy 24 of 24.
- *Not done:* `nestedIn` for a region of a several-region object; a `glsl:`
  block that needs a library file none of the scene's shapes use.
- *Seen, not explained:* `chain` came back `rounding` by 2 pixels three
  times, each in the first batch after the vite cache was cleared, and
  `identical` four times run alone. Its generated GLSL was byte-identical
  throughout.

**6 · The small equation translator.**
Bring `dual.js` in as part of `variety.js`. Delete `equations.js`,
`chebyshev.glsl`, the equation test fixtures, and `gen.mjs --equations`; put
`check_dual.mjs` in their place. Write `variety-pencil`'s Chmutov as an
equation.
*Check:* `check_dual.mjs` passes; the five variety scenes identical or
rounding.
**DONE, 10 December 2026.**
- `js/scenegen/equations.js` is now the small translator (166 lines of code,
  from 1,124), with the same five exports, so `varieties.js` did not change.
  It stays a file of its own, not merged into a `variety.js` as §7.1 first
  said: it imports nothing, so the check can run it in plain node.
- Deleted: `glsl/shapes/varieties/chebyshev.glsl`, the old test's suite and
  its 16 saved fixture files. `variety-pencil`'s Chmutov surface is the
  equation `8*x^4 - 8*x^2 + ... + 4`.
- The test is `render-tests/equations/check.mjs` (`node` it directly, or
  `npm run gen -- --equations`, which CI already calls). It checks value and
  gradient for all 42 formulas at 8,400 points (worst error 5e-9), and that
  every formula in four coordinates is homogeneous. The homogeneity check
  was kept after all: a deliberately non-projective formula fails it.
- The five variety scenes: `variety-tangle` identical, the other four
  rounding (0.08% to 0.34% of pixels); those four references were rebaked.
  The ten scenes identical; energy 24 of 24.
- The generator is now 1,197 lines of code (3,042 at the start).
- `docs/equation-transpiler.md` has a note at its top saying it describes
  the translator that was replaced.

**7 · Shared materials.**
Objects whose material text is the same, and does not read the point, share
one function.
*Check:* identical.
**DROPPED, 10 December 2026** (decision 13 of §2). Nothing was changed.

**8 · The error messages of §7.4.**
*Check:* one small case per message.
**DONE, 10 December 2026**, as described in §7.4. New: `js/scenegen/check.js`
(38 lines of code). `shapes.js` and `emit.js` grew by about 110 lines
between them, most of it the lists of what each function accepts; the
generator is 1,324 lines of code. The reserved-name list moved out of
`fmt.js`.
`render-tests/scenegen/checks.mjs` was rewritten and runs again
(`npm run gen -- --checks`): 37 mistakes that must be refused with their
message, 8 look-alikes that must be accepted, and 15 inputs no scene uses
with the GLSL they must give. All 60 pass. No scene's generated GLSL
changed (all 49 byte-identical), so nothing was rendered for this step
beyond the ten scenes and the energy test, which pass.

**9 · The files not yet examined.**
Read `catalogue.js`, `materials.js`, `knobs.js`, `fields.js`, `glslTag.js`,
`fmt.js` with the same question asked of the core: what is each line for, and
is it still needed. Merge `glslTag.js` and `fmt.js` into `glsl.js`.
**DONE, 10 December 2026.** The files are now those of §7.1.
- *`glsl.js`* is `fmt.js` and `glslTag.js` merged. There were two functions
  that turned a value into text (`valueText`, `lit`) and a third kind of
  value used only by `absorbFor`; there is now one, `lit(type, value)`, and
  `absorbFor` returns an ordinary `` glsl`...` `` fragment. `qLine` and `pad`
  were unused and are gone.
- *`declare.js`* is `knobs.js` and `fields.js`, which were near copies: one
  list, one `collect()`, one `clear()`.
- *`materials.js`*: a material is an object that writes itself (§7.1), so
  `emit.js` no longer imports the material model or holds the material
  writer. Materials chain (§3 rule 5). `withMedium` is `.withInterior`: a
  scene already says `interior:`, and "medium" also means fog and a region
  that bends light. The three-way "kind" of a material is gone; only "does
  it set mfp" was ever read.
- *`variety.js`* replaces `varieties.js`, which still returned the old
  generator's records and was wrapped by an adapter on each side. It builds
  a `Shape` directly. Its sources are those of §3 rule 1; `{eqn:}`, `{fns:}`
  and `{data:}` are gone (an equation is text, a file is read with
  `formulas()`, a hand-written body is `` glsl`...` ``). A formula's
  parameters and view are checked when `variety()` is called. The
  one-function-per-scene bookkeeping moved to `emit.js` as `owner.function`.
- *Checks restored*, dropped by mistake in step 2: a saved knob value naming
  no knob or of the wrong kind (warned, as before); a misspelled field on
  fog; a knob and a field with one name; an `accrete` gain of 1 or more.
  Not restored: the refusal of a `params` array in `settings.js`, the form
  before `values:`. No settings file has one.
- *New checks*: a misspelled option on `knob()` (was silently ignored); a
  material that is a function not yet called; a `choose()` branch whose
  index is an expression (the comment said it was not allowed and nothing
  refused it; light would not have bent there).
- *Fixed on the way*: two varieties in one object's shape both wrote a
  function named `data_<object>`. The second is now `data_<object>2`.
- *One rule for vectors*: a vector whose parts are all equal is written with
  one, whatever its size. A `vec2` used to be the exception
  (`vec2(9.0, 9.0)`); it is now `vec2(9.0)`, as a `vec3` always was. This
  changed the text, and nothing else, of `cubeGrid`, `kleinian` and
  `kleinianSpiral`.
- *Layout of the generated GLSL*, so it reads as written by hand: the fields
  of a material have their `=` signs in one column; a material's name is a
  comment two spaces after `defaultMaterial();`; brackets go round an
  expression about to be multiplied or divided only if it needs them
  (`factor()` in `glsl.js`), and that `*` or `/` is written tight:
  `return sphereDistance(q, 1.0)*0.65;`. A point used once still gets its own
  line (`vec3 q = p - LAMP_P;`): left as it is, on purpose. Compared with
  spacing ignored, 46 scenes are unchanged and 9 lines differ in the other
  three (`transform`, `hyperbolic`, `poincareMarble`), each a pair of
  brackets removed.
- *Scenes and presets rewritten to the new forms*: `withSurface` in `beer`,
  `bottle`, `bottleTorus`, `bottleTorusClearcoat`, `kleinianLimit`; the
  variety forms in `variety-tangle`, `variety-pencil`; every named material
  in `js/presets/`.
- *Check:* the generated GLSL and the settings handed to the harness are
  byte-identical for all 49 scenes, apart from the vector rule and the
  layout above. `--checks` is 87 cases (was 60), all pass. `--equations`
  agrees on all 42 formulas. The ten scenes render identical, and so do
  every scene whose text changed by more than spacing (`cubeGrid`,
  `kleinian`, `kleinianSpiral`, `hyperbolic`, `poincareMarble`) and
  `variety-tangle`, `variety-pencil`, `beer`; energy 24 of 24. The generator
  is about 1,170 lines of code (1,324 before; 3,042 at the start).
- *Not done here:* `js/scenegen/README.md` still names the old files. It is
  on step 10's list.

**10 · Docs, tests, cleanup.**
Rewrite `docs/scene-authoring.md`. Update `docs/generator.md`,
`docs/shape-modifiers.md`, `docs/scene-system.md`, `docs/shape-library.md`,
`docs/generator-internals.md`, `readme.md`, `js/scenegen/README.md`. Close the
ROADMAP items this settles (the generator pass; bounds on rotated and scaled
objects; blending two shapes; the name `choose()` is untouched). Turn the
edge cases of `render-tests/scenegen/checks.mjs` into checks on the new
output, starting from `test-scenes/`. Regenerate the saved copies of
generated GLSL in `render-tests/goldens/`. Update CI. Delete
`docs/scene-system-prototype/` once everything in it has landed.
*Check:* all scenes, the energy test, and the owner's eye.
**DONE, 10 December 2026**, except the owner's eye.
- *The docs were first read in full against the code*, and that turned up
  refusals the old docs promised which the rebuilt generator no longer made.
  Restored, each with a case in `checks.mjs`: `.radial()` with a count that
  is not a whole number of 2 or more (it gave a wrong picture, silently);
  `.modify()` given a statement; a `bound:` on an object intersected exactly
  (it was ignored); a sheet's face whose material sets an interior (the
  tracer can read it: `regionAt` does not skip sheets). Tried and found to
  work, so now allowed where the old generator refused: a sheet that is
  shelled (two sheets, the faces of the skin), and a marched sheet that is
  turned or scaled.
- *Also fixed:* `.placed()` dropped the shape's data, where the other
  methods that move the point keep it. A scene with nothing marched, or
  nothing intersected exactly, now writes `return maxDist;` for that
  function, in place of a body with a blank line in it.
- *The doc set.* Current: `scene-system.md` (the model), `scene-authoring.md`
  (rewritten), `generator.md` (rewritten: it takes §2 to §8 of this file and
  what was still true in the old one), `shape-library.md` (rebuilt around
  what is current), `varieties.md` (new), and `material-fields.md`,
  `shape-data.md`, `curved-light-scenegen.md` (corrected). Moved to
  `docs/history/`, each with a line at its top saying what replaced it: this
  file, `shape-modifiers.md`, `authored-modifiers.md`, `variety-builder.md`,
  `equation-transpiler.md`, the old `shape-library.md` (as
  `shape-library-migration.md`), and `generator-internals.md`, which had
  never been committed. `readme.md`, `ROADMAP.md`, `js/scenegen/README.md`
  and `glsl/shapes/varieties/README.md` were corrected, and three ROADMAP
  items closed. Comments in scenes and in the library that pointed at a
  moved doc were repointed.
- `docs/scene-system-prototype/` is deleted. CI needed no change.
- *Check:* all 49 scenes against their references: 48 identical, `chain`
  rounding in the full run and identical on its own (the flake noted in step
  8). Energy 24 of 24. `--checks` 95 cases. `--equations` 42 formulas. Every
  link in `docs/` leads somewhere, apart from three in the records here that
  name files since deleted.

---

## 11 · How to test

- **Ten scenes, one per mechanism:** `glassball` (traced, the room, a light),
  `chain` (modifiers and bounds), `cocktail` (several regions), `transform`
  (rotate and scale), `rock` (displace, a field), `subsurface` (nested,
  scattering), `sheet`, `variety-barth` (a variety as a sheet), `luneburg`
  (curved light), `polytope4d` (shape data).
  `npm run render-diff -- glassball chain cocktail transform rock subsurface sheet variety-barth luneburg polytope4d`
- **The energy test:** `npm run render-diff -- --energy`.
- **Reading a result.** `identical` and `rounding` are fine. For `CHANGED`,
  do not guess: bake 1024-frame references from the old code
  (`--bake --frames 1024`), compare the new code against them, and compare
  both with the noise floor, which is the old code with its seed shifted
  (`initRandom(fragCoord, frameNumber + 5000.)` in `glsl/tracer/main.glsl`).
  A change smaller than the re-seed is noise.
- **Why a result can be non-identical with the same mathematics:** the
  graphics compiler rounds restructured float arithmetic differently, and one
  changed bit in a normal sends that path elsewhere. Reordering functions and
  moving struct assignments do not do this; changing how an sdf or a normal
  is reached can.
- **Trying something without touching the repo:** copy the committed tree
  (`git archive HEAD | tar -x -C <dir>`), link `node_modules` into it, and run
  `node scripts/render-diff.mjs` there.
- Small renders are capped at 60 frames a second, so to compare speed use
  `--smoke --frames 120 --size 1920x1440`.

---

## 12 · Open points

- **A blended shape has no "which part" answer.** With two shapes there is no
  single one to ask. A material on a union cannot read shape data.
- **`.modify(expr)`** takes an expression of `d` and `q` and the prototype
  substitutes the real variable names into the text. It is the one place the
  new core edits scene-written text.
- **A material still finds out whether it needs `q`** by looking for the
  letter in its text, as today. That follows from letting a material value be
  a text fragment with an implied `q`; it is not a property of the generator.
- **The dispatcher lists** (`sdfOf`, `materialOf`) are chains of `if`. A
  `switch` would read as well; not decided.
- **Later, not in this plan:** the camera controls, light aiming, the
  material preset pass, and the other ROADMAP items are untouched.
