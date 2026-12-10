> **A record, not a guide.** A reading of the generator as it stood in early December 2026, just
> before it was rebuilt. Every file it names was replaced. The generator now:
> [../generator.md](../generator.md).

# The generator, as built

A reading of `js/scenegen/` in December 2026: what each part does, what the
generated code is, and where the complexity sits. `generator.md` is the design
record (why it was built); `scene-authoring.md` is how to write a scene. This
file is how the code works today.

## 1 · What it does, in one paragraph

A scene is a JS file, `scenes/<name>/src/scene.js`. It calls builder functions
(`object`, `group`, `sheet`, `lib.sphere(...)`, `knob`, materials) and exports
one description: a tree of plain records. When the page loads, `emit(description,
settings)` turns that description into one string of GLSL, the *scene chunk*.
`buildTraceShader` puts the chunk into the tracer at its `#pragma scene` line.
Nothing generated is saved to disk, except the copies in
`render-tests/goldens/` that the tests compare against.

```
scene.js --builders--> description --plan.js--> units --emitter.js--> chunk (GLSL text)
settings.js ------------------------------------------^ (knob values, camera)
glsl/shapes/*.glsl --catalogue.js (parsed)--> lib.*  ----^ (signatures; source inlined)
```

## 2 · The contract with the tracer

The tracer calls fourteen names that the chunk defines. That is the whole
interface.

| name | what it is |
|---|---|
| `N_OBJ`, `gSDF[]` | how many regions; one distance slot for each |
| `sdfAll(p)` | fill `gSDF` with every region's exact distance |
| `sdf_Scene(tv)` | the distance the marcher steps by: marched objects only, with bounds |
| `trace_Scene(tv)` | nearest exact intersection among the objects that have one |
| `normalOf(id, p)` | a region's normal |
| `materialOf(id, p, n, front)` | a region's material at a point |
| `mediumOf(id, p)` | a region's interior only |
| `isSheet(id)` | is this a two-sided surface with no interior |
| `insideOf(id, p)` | is p inside this region (only in scenes that scatter) |
| `isMedium(id)`, `indexFieldOf(id, p)` | curved-light regions (only when a scene has one) |
| `numLights()`, `lightSphere(i, c, r)` | the sphere lights that light aiming may aim at |

Everything else in a chunk exists to implement those: one `sdf_`, `normal_`,
`material_`, `medium_` function for each region, and optionally `bound_`,
`trace_`, `inside_`.

`emit()` also returns settings for the harness: the knob list with current
values, the sky, march overrides, and up to three `#define`s it derives
(`SCENE_SUBSURFACE`, `SCENE_HAS_MEDIA`, `SCENE_AMBIENT_MEDIUM`).

## 3 · What a chunk is made of

Across the 49 scenes the chunks total 18,233 lines.

- **5,202 lines are library source copied in.** A shape file a scene names
  (`room.glsl`, `kleinian.glsl`) is pasted at the top of the chunk, comments
  and all. The six vocabulary primitives and the operators are not pasted;
  they are already in every shader.
- **13,031 lines are generated or authored.** In a typical scene this is, in
  order: region ids, constants, fields, sdfs, bounds, normals, materials,
  traces, dispatchers, the two entry points, the lights.

For the `rock` scene (three objects), the generated part is about 170 lines.
Of those, the lines that say something specific to the scene are about 25: the
constants, three `sdf_` bodies, one bound, and the material assignments. The
rest is the same for any scene with three objects: the 4-tap normal written
out three times, and five dispatchers that are `if(id == ...)` chains. GLSL
has no function pointers, so a table of functions has to be written as a
chain of ifs, once for each thing the tracer can ask.

The generator writes no mathematics. Every formula it emits is a call into
`glsl/shapes/` or `glsl/tracer/`, with four exceptions, all short and fixed:
the 4-tap normal, the world-to-local transform (`toLocal_`), the Lipschitz
divisor for displacement (`d/(1 + amp*gradBound)`), and the variety code from
the equation transpiler (§6).

## 4 · The files

4,470 lines of JS, plus the command-line tool and its edge-case checks.

| file | lines | what it does |
|---|---|---|
| `index.js` | 32 | the list of what a scene may import |
| `nodes.js` | 175 | `scene`, `object`, `group`, `sheet`: check the keys, return a record |
| `knobs.js` | 74 | `knob()`: a record, also pushed onto a module-level list |
| `fields.js` | 66 | `field()`: a GLSL function plus its declared bounds, same list mechanism |
| `glslTag.js` | 71 | the `` glsl`...` `` tag, and the one rule for turning a JS value into GLSL text |
| `fmt.js` | 108 | number and vector formatting, indentation, the reserved-name list |
| `materials.js` | 213 | `material()`, `choose()`, merges; reads the field names out of `material.glsl` |
| `catalogue.js` | 269 | reads every file in `glsl/shapes/`, finds `<stem>Distance/Trace/Bound/…Data` by regular expression, and makes `lib.<stem>` |
| `combinators.js` | 467 | the eleven shape modifiers |
| `plan.js` | 655 | turns each node into a *unit*: its constants and the text of its functions |
| `emitter.js` | 672 | checks across units, prints the sections, merges saved knob values |
| `varieties.js` | 250 | `variety()`: an equation as a shape |
| `equations.js` | 1,418 | parses equations, evaluates them in JS two ways to verify them, emits dual-number GLSL |
| `scripts/gen.mjs` | 286 | prints a chunk; runs the goldens, checks and equations gates |
| `render-tests/scenegen/checks.mjs` | 252 | edge cases no scene uses |

## 5 · How a scene goes through it

**Building the description.** `lib.sphere({radius: 2})` returns
`{__shape, stem, entry, values}`, where `entry` is what the catalogue parsed
from `sphere.glsl`. A modifier such as `displace(shape, {...})` returns the
same shape with one more entry on its `mods` list. Each entry holds a
`plan(fx)` function, so a description is records plus closures, not data
alone. `knob()` and `field()` return a record and also push it onto a list in
their module; `scene()` empties those lists onto the description. That is
what lets a knob be declared anywhere, including inside a preset.

**Planning (`plan.js`).** For each node, `planNode` produces a unit:

- the constants (`ROCK_P`, `ROCK_RADIUS`). A number becomes a named constant;
  a knob stays a bare uniform name; a `` glsl`` `` fragment is written inline.
- the sdf. `chainBody` folds the modifier chain into the statements of one
  function: get the local point, apply the domain folds (mirror, repeat),
  call the shape, apply the distance modifiers (displace, carve, clip), divide
  by the Lipschitz divisor, multiply by the smallest scale.
- the bound. `chainBoundExpr` walks the same chain: start from the shape's
  own `Bound`, and each modifier keeps it, enlarges it, or replaces it.
- whether the object is traced exactly or marched. It is traced only if the
  shape has a `Trace` and nothing modifies or transforms it.
- one region record for each material slot (a group has several).

A unit's functions are already text at this point. The unit also carries the
lines it contributes to `sdfAll` and `sdf_Scene`.

**Emitting (`emitter.js`).** Checks that need the whole scene run here: names
unique, nested regions declared before their container, each `uses:` actually
used. Then each section is printed from the units, and the materials are
turned into `material_` and `medium_` functions:

- a bundle becomes `defaultMaterial()` followed by one assignment per field;
- a `choose()` becomes an `if` chain of those;
- a hand-written body is placed as it is.

For any of them, the emitter adds `vec3 q = ...;` and any shape data
(`faceData`) at the top if the text mentions those names.

## 6 · The equation transpiler

`equations.js` is a third of the generator and is a separate thing from the
rest. A variety is written as an ordinary float formula. The transpiler parses
it (expressions, and a subset of statements: counted loops, if/else, helper
functions), and emits a second version in which every number is a `vec4`
holding the value and its three partial derivatives. One evaluation then
gives the value and the gradient, which is what the distance estimate needs.

It also contains a JS interpreter for the same formulas, run two ways (plain
and dual), so that `gen.mjs --equations` can check each formula's gradient
against finite differences and check homogeneity for projective ones.

The March tracer did this by hand: formulas were written against a
dual-number type `T`, and a macro evaluated them three times, once for each
partial.

## 7 · Where the complexity is

Observations from the reading. None of these is a bug.

1. **Readable output is a large share of the code.** `chainBody` has rules to
   leave out `q` and `d` when nothing needs them, to fold the last modifier
   into the `return`, to align columns, and one option (`forceD`) that exists
   to keep the form "the goldens pin". The rule in `generator.md` is that
   output should be code a person would be happy to read. That rule is paid
   for here.
2. **The plan is half data, half text.** Units hold finished function text
   and closures that print lines. The emitter then edits text: nesting is
   handled by `marchedBlock.replace(marchCall, shell)`, a string replace on
   an already-printed block.
3. **Several decisions are made by searching text.** Whether to declare `q`
   (`/\bq\b/` on the body, which a comment containing "q" also matches),
   which shape data to supply, whether a `uses:` is stale, and whether a
   `modifier()` expression contains a statement.
4. **GLSL is parsed with regular expressions in three places**: shape
   signatures (`catalogue.js`), the material structs (`materials.js`), and the
   variety formulas (`equations.js`, which has a real parser). The first two
   are what make "no companion JS files" possible.
5. **Module-level state.** The knob and field lists are filled as a side
   effect of calling `knob()` and emptied by `scene()`. There is code to cope
   with hot reload and with a scene that throws half-way.
6. **Three ways to write a material**, and the emitter knows different
   amounts about each: it can read a bundle, partly read a `choose`, and not
   read a hand-written body at all (so it assumes that one might scatter).
7. **About 270 lines are error messages** (6% of the code, more than a
   hundred distinct checks). They are specific and useful. They are also a
   reason the files are long.

## 8 · What is used

For sizing only; what scenes happen to use today is not an argument for or
against a feature. Of 49 scenes: `object` in 41, `` glsl`` `` bodies in 32,
an authored `bound:` in 11, `group` in 8, `clip` in 8, `uses:` in 7,
`variety` in 6, `rotate:` in 5, `sheet`/`displace`/`field`/`nestedIn` in 3
each, `carve` and `repLim` in 2, `choose` in 1 (through `room()` it is in
most scenes).
