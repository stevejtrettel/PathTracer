> **A record, not a guide.** This is the plan by which the shape library was moved from
> `glsl/objects/` to `glsl/shapes/` in the summer of 2026, as it stood when the move was
> finished. The library as it is now: [../shape-library.md](../shape-library.md).

# The shape library

*DESIGN + MIGRATION PLAN (July 2026, branch `scene-builder`). **ALL STAGES EXECUTED.** `glsl/objects/` is deleted; `glsl/shapes/` is the whole library. `glsl/shapes/` is the library the scene generator
draws from; `glsl/objects/` is the pre-generator library, now an archive. This
file says what the finished library looks like, and stages the move. Authoring
how-to: [scene-authoring.md](../scene-authoring.md) §3; the emitter contract:
[generator.md](../generator.md) §2.7.*

---

## 1 · Two layers, one rule

The library splits on a line that is already there in the code, but was never
named:

- **Vocabulary** — the operators (`opSmoothUnion`, `opRepLim`, `opCarveFbm`) and
  the handful of primitives used *all the time*: `box`, `cylinder`, `cone`,
  `torus` (called by the library's own content files, so they must always be
  available), plus `sphere` and `plane` (in nearly every scene — sphere is in 18
  of 33).
- **Content** — a named thing you put in a scene: a gem, a Kleinian limit set, a
  hyperbolic honeycomb, a variety. **And the occasional primitives**: the
  platonic solids, `boxFrame`, `capsule`, `ellipsoid`, `doubleCone`, `triangle`.
  A dodecahedron is a primitive by taxonomy, but nothing composes one and no
  scene has yet wanted one, so every shader should not pay for it.

Those are **two different axes**, and conflating them was an early mistake here.
The FOLDER says what the math is; the vocabulary list says whether every shader
compiles it. So `primitives/` legitimately holds both.

**Content uses vocabulary. Content never uses content.** That is not an
aspiration — it is a measured fact about the library as it stands. A scan of
every file in `glsl/shapes/` for references to names defined in any *other*
file there returns **zero cross-file dependencies**. Every edge points out of
the library into the always-compiled layer.

So the rule is:

> **The vocabulary is always compiled. Content is included when a scene names it.**

That is the entire dependency contract, and it needs no mechanism: no `uses`
annotation, no import statement, no reference scanner, no topological sort. An
author writes a file and calls any primitive or operator, exactly as today.

This was reached by elimination. A `//@uses <stem>` annotation was designed and
rejected — it restates a dependency the call already expresses, so it can go
stale, and it would need a validator to police it. Deriving the include set by
scanning for referenced-but-undefined identifiers was designed and also
rejected — it is a real mechanism (index, transitive walk, cycle detection,
over-inclusion) built for a graph with no edges. Both were solving a problem
that only exists if the vocabulary is on-demand.

**If a content file ever genuinely needs another content file, promote the
shared math into the vocabulary.** That is the escape hatch, and it is a good
forcing function: it is exactly the moment you want to notice that two models
share geometry.

---

## 2 · The tree

```
glsl/shapes/
  _vocabulary.glsl        THE DEFINITION of what is always compiled: its
                          #include list is what tracer.glsl compiles AND what
                          the catalogue reads to decide what not to inline, so
                          the two cannot drift. Out of the list is the default.

  primitives/     catalogue · MIXED   exact closed forms
                  always compiled:  box sphere plane cylinder cone torus
                  on demand:        triangle capsule ellipsoid boxFrame
                                    doubleCone tetrahedron octahedron
                                    dodecahedron icosahedron

  ops/            ALWAYS COMPILED · not catalogue   the operators
                  smooth.glsl   opSmoothUnion / Intersect / Subtract
                  fold.glsl     opSym* opRep opRepLim opRadial* opElongate
                  carve.glsl    opCarveFbm opAccreteFbm (+ private opCarveCell)

  ──────────────────────────────────────────────────────────────────────
  models/         on demand    gem bottle bottleTorus cocktailGlass pint
                               trefoil kleinBottle bunny hypDod hypCoxCube
  fractals/       on demand    apollonian kleinian menger breathe
                               apollonianGasket        (kleinianSpiral deferred)
  tilings/        on demand    hyperbolicHoneycomb cubeGrid
                                                (hyperbolicHoneycomb2 deferred)
  environments/   on demand    room checkers
  varieties/      on demand    the formula catalogue (unchanged)
  vendor/         on demand    the 27 NVIDIA/shadertoy models (§7)
```

Buckets are by **what the math is**, not by vibe: `primitives/` = exact closed
forms; `fractals/` = escape-time estimators (a DE, a fudge factor, orbit
traps); `tilings/` = periodic or infinite structures; `models/` = hand-authored
named objects; `environments/` = the ones whose solid is the *outside* (the
room) or which are unbounded ground.

Stems stay globally unique, so a scene still writes `lib.torus` — **folders are
organisation only, never part of a name.** Duplicate basenames are a loud load
error.

`ops/` is deliberately **not in the catalogue**: an operator is not a shape, has
no `<stem>Distance`, and can never appear as `lib.<x>`. The catalogue skips the
folder wholesale, the way it already skips `varieties/`. This is cleaner than
tagging every ops file `//@noshape`.

---

## 3 · One naming scheme

Five schemes exist today (`bBox`, `sdTorus`, `cylinderDistance`, `opMinDist`,
`sdgBox`). One survives:

| form | is | where |
|---|---|---|
| `<stem>Distance(vec3 p, …)` | the shape, `p` local | any catalogue file |
| `<stem>Bound` / `<stem>Trace` / `<stem><Name>Data` | optional catalogue surface | as [generator.md](../generator.md) §2.7 |
| `op<Verb>(…)` | an operator | `ops/` only |
| `<stem>_helper(…)` | file-private | any file |

`sd*`, `b*`, `*Dist` and `*Vec` are all retired. Concretely:

| today | becomes |
|---|---|
| `bBox(p, h)` | `boxDistance(p, h)` — same formula, `bBox` *was* the exact box sdf |
| `bCyl(p, vec2(r,h))` | `cylinderSlab(p, r, h)` — **not** `cylinderDistance` (see below) |
| `sdTorus(p, ra, rb)` | `torusDistance(p, ra, rb)` |
| `sdCappedCone(p, h, r1, r2)` | `coneDistance(p, h, r1, r2)` |
| `cylinderDistance` (in computations) | `primitives/cylinder.glsl`, same name |
| `opMinDist` / `opMaxDist` | `opSmoothUnion` / `opSmoothIntersect` |
| `opSubtractDist` | `opSmoothSubtract` |
| `sdgBox`, `opMinVec`, `opMaxVec`, `opOnionVec`, `opSubtractVec`, `opRevolutionOutputNormal` | **deleted** (§4) |

There is then exactly **one** box SDF in the codebase, and it is both the
vocabulary function and the `lib.box` catalogue entry — the duplication that
made `bBox` and `boxDistance` coexist is structurally gone.

**`bCyl` is not a duplicate of the cylinder, and must not be folded into it.**
It returns `max(radial, axial)`, which is exact *inside* but an
UNDERESTIMATE outside the rim; `cylinderDistance` is the exact rounded capped
cylinder. Both are conservative, so both are legal bounds — but they return
different numbers, and every current caller uses `bCyl` in a `<stem>Bound`.
Folding them would silently retune every bound in the library. So
`primitives/cylinder.glsl` carries an honest pair: `cylinderDistance` (exact,
the `lib.cylinder` entry) and `cylinderSlab` (the cheap max-form, for bounds).
Two functions because they are two functions — not accretion.

---

## 4 · What dissolves: `computations.glsl`

The file is 373 lines and the last live thing under `glsl/objects/`. Audited
against every reference in `glsl/`, `js/` and `scenes/`:

| | n | disposition |
|---|---|---|
| **Dead surface from a deleted engine** | 6 | `opMinVec`, `opMaxVec`, `opOnionVec`, `opSubtractVec`, `opRevolutionOutputNormal`, `sdgBox` — the analytic **normal-blending** family, obsolete since the 4-tap normal. **Zero callers, including in `legacy/`.** Delete |
| **Unused but legitimate surface** | 6 | `opRevolution`, `opTwist`, `opExtrusion`, `opRound`, `opRep`, `opElongate`. Keep (house rule: never delete unused library surface) — but `opTwist`'s hardcoded `k = 50.0` becomes a parameter |
| **Live operators** | 14 | → `ops/`, renamed per §3 |
| **Primitives in disguise** | 5 | `bBox`, `bCyl`, `cylinderDistance`, `sdCappedCone`, `sdTorus` → `primitives/` |

The `*Vec` family is worth calling out against the house rule. It is not
*unused surface* — it is surface for **an engine that no longer exists**.
Analytic normal blending was replaced wholesale by the 4-tap, and nothing has
called these since, not even the archive.

Two further faults the split fixes: `smin(a,b,k)`
([math.glsl:15](../../glsl/tracer/math/math.glsl#L15), polynomial) and
`opMinDist(a,b,k)` (quadratic) are **two different smooth mins, both live** —
`ops/smooth.glsl` becomes the single home, and the engine keeps `smin`/`smax`
for its own use. And `bBox` vs `boxDistance` is one function written twice.

**The layering, stated once:** `glsl/tracer/` is the engine — always compiled,
owns `smin`/`smax`/`rot2`/`fieldHash`/noise. `glsl/shapes/` is the library.
Library may call engine; engine never calls library.

---

## 5 · The stages

Each stage is behavior-frozen and independently verifiable. Renders must not
change; where the emitted text changes, the goldens are re-baked deliberately
and the diff is the review.

**Verification vocabulary**, per stage:

```
npm run gen -- --catalogue          what the parser believes
npm run gen -- --goldens            byte-compare every scene's chunk
npm run gen -- --goldens --write    re-bake, after eyeballing the diff
node scripts/render-test.mjs --budget 60000 <scene>...   pixels (quiet machine)
```

### Stage 1 · Subfolders

Catalogue glob goes recursive (`glsl/shapes/**/*.glsl`, minus `ops/` and
`varieties/`); add the duplicate-basename error; move the existing 15 files
into `models/`, `fractals/`, `tilings/`, `environments/`, `primitives/`.

Nothing else changes. Goldens shift **only** in the
`//--- library: glsl/shapes/<path> ---` banner lines — a comment-only diff, and
a good first proof that the glob change is inert.

### Stage 2 · The vocabulary layer

The big one. `computations.glsl` dissolves:

1. `ops/{smooth,fold,carve}.glsl` and `primitives/*.glsl` written, names per §3.
2. `_vocabulary.glsl` aggregates them; the tracer (now `glsl/tracer/tracer.glsl`)
   includes it instead of `computations.glsl`.
3. **One emitter change**: a catalogue entry under `primitives/` is already
   compiled, so the include loop must not inline it again (duplicate
   definitions = compile error). One boolean derived from the folder path,
   in the include loop at [emitter.js:460](../js/scenegen/emitter.js#L460).
4. Call sites updated — 4 shape files (`bottle`, `bottleTorus`, `cocktailGlass`,
   `pint`, plus `box`/`room`/`cubeGrid` on `bBox`) and **exactly 3 scenes**:
   [proto](../../scenes/proto/src/scene.js#L38) (×3),
   [transform](../../scenes/transform/src/scene.js#L50) (×1).
5. `combinators.js` updated for the operator renames.

Goldens change substantively (renamed calls inside inlined library text).
Re-bake, then render-test the affected scenes byte-for-byte: `proto`,
`transform`, `bottle`, `bottleTorus`, `cocktail`, `negroniForOne`, `beer`,
`glassball`, `cubeGrid`, plus one room scene.

### Stage 3 · Primitives completed

The 12 remaining from `objects/basic/`: torus, cylinder, capsule, cone,
doubleCone, ellipsoid, boxFrame, gdf, tetrahedron, octahedron, dodecahedron,
icosahedron. Mechanical (§6), with two real edits:

- **The platonics are a rewrite, not a port.** `gdf.glsl` is macro machinery
  (`#define fGDFBegin`, `GDFVector13`…) — hostile to "plain functions of a point
  and floats". Rewrite as an explicit `max` over face normals, one plain
  function per solid.
- **They gain a `size` parameter.** `dodecahedron` currently hardcodes
  `scale = 0.7`, `r = 1.0` and takes nothing.

Additive: no existing scene changes, goldens unchanged. `--catalogue` gains 12
entries.

### Stage 4 · Models — DONE

`bunny`, `trefoil`, `kleinBottle`, `hypDod`, `hypCoxCube`. `bunny`'s **domain
guard** (`if(length(p) > 1.) return size*(length(p)-.8);`) stays inline in the
Distance — it is *not* a bound: the sdf is invalid outside the ball, so a
`<stem>Bound` early-out would still let it paint garbage inside the margin band.

**`line.glsl` moved to Stage 6.** It is not a shape — it is a `Line` struct plus
`lineDist`/`lineNormal`, and its only consumers are the cubic family
(`cubicSurface`, `cubicLines`, `plateLines`). Porting it before them would mean
guessing an interface with no callers to check it against.

### Stage 5 · Fractals — DONE (partial, by decision)

`menger`, `breathe`, `apollonianGasket`. **`hyperbolicHoneycomb2` and
`kleinianSpiral` are deliberately deferred** — to be looked at later, together
with the question of whether the spiral is a distinct estimator or another box of
the existing `kleinian`.

`apollonianGasket` shares its fold family with `apollonian` (fract-fold with a
shifting offset versus round-fold with an inversion-radius morph; at offset 0.5
the folds agree) but not its framing: an outer inversion plus a unit-ball clip
make it a ball-shaped packing. Two framings, two files.

**`apollonianGasket` rendered as a smooth sphere until Sep 2026** because of
its saved `foldOffset`, 0.877: away from 0.5 the fract-fold fills in, and at
0.877 ~98% of the ball lies under the default epsilon. The estimator was never
broken and needs no epsilon override. At 0.5 it renders at the default marcher
settings, and the scene's knob is limited to 0.4..0.6. Two earlier diagnoses
(a 1e-7 epsilon, then a broken estimator) were both wrong; its header has the
measurements.

`breathe` lost four helpers to the engine — `br_pR`, `br_smin`, `br_smax` were
verified bit-identical to `rot2`, `smin`, `smax`, and `br_vmax` was dead. It has
**no bound**, deliberately: the ellipsoid in its estimator is a void SUBTRACTED
from the middle, not a clip containing the form, so a bound derived from it
excluded the shape and rendered it invisible. The outer extent comes from the IFS
escape and would have to be measured before it could be asserted.

### Stage 6 · The cubic family — PILOT DONE

`scenes/cubicSurface` ported as **one group with five regions** (surface, three
line classes, ring). The legacy `_cachedVal`/`_cachedGrad`/`_cachedPos`/
`_cachedBBox` file globals are gone: a group evaluates the polynomial once into
locals and feeds all five regions, which is what those globals were faking.

The four old library files mostly **dissolved** rather than porting: `checkers`
is six `cylinderDistance` calls, the 2D helpers already lived in the scene, and
the const arrays are scene data read straight from the machine-written
`scene3d.glsl` (filename kept, so a regeneration from `cubic-lines` drops in).

Two genuinely new library files:
- **`ops/curve.glsl` — `opCurveTube`**, the generalized boundary ring: a tube
  around the curve where ANY two implicit surfaces cross, given each one's value
  and gradient. The legacy hardcoded the sphere case (`nb = normalize(pos)`).
  Also draws the curve where two varieties meet each other.
- **`primitives/line.glsl`** — an infinite line thickened to a radius. Content,
  not vocabulary; unbounded, so no `<stem>Bound` ever.

**The surface is deliberately not a `variety()`.** A general cubic's 20
coefficients are machine-generated data, not a formula. Forcing them through the
equation builder would need the `cubic-lines` exporter to emit JS, would compute
the polynomial twice (surface and ring could no longer share one evaluation), and
would change the picture — `DE()` adds a damping term (`+ 5·k`) the legacy
`val/(|grad| + 0.001)` does not have. `variety()` remains right for the 14
*formula* varieties.

**Deferred:** wiring the tube into
the modifier chain as `edgeTube(clip(variety(...)))`. The chain passes distances
between stages, so the variety's gradient dies at the base and the clip's is
never computed. Real generator surgery — worth doing on a second and third
caller, and promoting it changes call sites only, never the maths.

**Still owed:** `cubicPlane` (the 2D diagram — same recipe, easy follow-on) and
`cubic-landscape` / `cubic-portrait` (twice the size, carry the `rotXZ`/
`standUp`/`plateRot` machinery the ROADMAP wants rewritten; one has a broken
camera). `line.glsl` landed here as planned.

### Stage 7 · vendor/ — DONE

**26 models ported** into `glsl/shapes/vendor/`, catalogued as `<stem>(size)
[bound]`. Additive: no scene changed, goldens untouched.

`basicGeometry/` (19 files) is dropped — duplicates of our own primitives — and
goes with the rest of `glsl/objects/` in Stage 8.

Per file the port is minimal: the corpus's bare `sdf(vec3)` becomes
`<stem>_sdf`, and two functions are appended — a `size` parameter (the corpus
had none) and a bounding sphere. The original copyright block is preserved
verbatim above the maths.

**27 became 26**: the corpus's `Menger` collided with our own
`fractals/menger.glsl` (the duplicate-basename guard from Stage 1 caught it).
Dropped rather than renamed — we already have IQ's Menger ported properly with a
size parameter, and dropping the corpus copy sheds an NC-licence obligation for
nothing lost.

⚠ **TWO CAVEATS, both carried over rather than fixed.**

*Bounds are guesses.* The corpus documented only "most models <= 1.5, PixarMike
and Serpinski ~3", so every model gets `2.2*size` (`3.5*size` for those two) and
errs LARGE deliberately: too tight punches a visible hole, too loose only costs
march steps. Tighten by eye once a model has a scene.

*Internal names collide.* These files were written to be compiled ONE AT A TIME.
A scan found **33 symbols shared by two or more files** — `RotMat` in 10 of
them, `sdBox` in 9, `sdSphere` in 7, `map` in 5. So naming two vendor models in
a single scene may fail to compile. The emitter inlines only what a scene names,
so one-at-a-time works fine, which is how the corpus was always used. Fixing it
properly means prefixing every internal symbol across 26 files — mechanical but
large, and worth doing only if a scene actually wants two.

### Stage 8 · Delete `glsl/objects/` — DONE

The tree is gone. Every file was either ported, dissolved into a scene, or
dropped by decision — the condition was "delete only what has been ported", and
it is now met rather than waived.

The last five, and where each went:

| file | disposition |
|---|---|
| `polytopes/polytope4D.glsl` + `makePolytopes.glsl` | ported → `models/polytope4D.glsl` + six presets + `scenes/polytope4d` |
| `multiMaterial/poincareMarble.glsl` | dissolved → `scenes/poincareMarble`: it was a composite struct with hand-written interface logic, which is `nestedIn:` now |
| `fractals/kleinianSpiral.glsl` | dropped by the owner after the comparison |
| `fractals/hyperbolicHoneycomb2.glsl` | dropped by the owner (incorrect) |

Also gone with the tree: `objectAPI.glsl` and the `OBJECT_*` macros, and
`sdf_gallery/basicGeometry/` (19 duplicates of our own primitives).

**An intermediate state is worth recording as a lesson.** These five were
deleted once, early, behind a "retrieval pointer" in this document — the
condition was checked, found unmet, written down, and then overridden anyway.
They were restored. Git history is not a substitute for unfinished work being
visible on disk, and a conditional instruction means the condition is obeyed,
not annotated.

---

## 6 · Adding a shape (the recipe)

The payoff. To add a library shape, write one file:

```glsl
//----------------------------------------------------------------------------
// WIDGET — what it is, what the parameters mean, and any math worth knowing.
//----------------------------------------------------------------------------

//file-private helpers carry the stem
float widget_lobe(vec3 q, float k){ … }

// p is in the widget's own coordinates (origin at …)
float widgetDistance(vec3 p, float size, float twist){
    return opSmoothUnion(widget_lobe(p, twist), cylinderDistance(p, size, 1.0, 0.05), 0.1);
}

//optional: a conservative bounding sdf; params must be a subset of Distance's
float widgetBound(vec3 p, float size){ return length(p) - 1.4*size; }
```

Drop it in the folder that matches what it is. That is the whole procedure —
`lib.widget({size, twist})` now exists, typos throw with the real parameter
names, and any primitive or operator is callable with no declaration.

Porting one legacy object is the same, plus: delete the `struct`, delete
`OBJECT_API*`, `sdf(vec3 p, Type obj)` → `<stem>Distance(vec3 p, …floats)`
with the struct fields becoming parameters, `bound(vec3 p, Type)` →
`<stem>Bound`, prefix the private helpers, and write the header comment
explaining the math (the ports so far are the standard —
[gem.glsl](../../glsl/shapes/models/gem.glsl), [cubeGrid.glsl](../../glsl/shapes/tilings/cubeGrid.glsl)).

Demos come later, as their own pass: every shape earns a scene so it is
render-tested rather than orphaned. (`menger`, `trefoil` and `hypDod` — once
flagged here as unexercised — now have `scenes/menger`, `scenes/trefoil`, and
`scenes/poincareMarble`/`scenes/hyperbolic`; the vendor bucket remains mostly
scene-less by choice.)

---

## 7 · Open

1. ~~Do the 27 vendored models stay?~~ **Yes, in `vendor/`** (decided, Stage 7).
2. **Is the taxonomy right?** Six buckets; `environments/` is the one I am least
   sure earns its own folder over folding `room`/`checkers` into `models/`.
   Proceeding as designed; cheap to fold later, since folders are not names.
3. `polytopes/` — deferred, needs a design.

## 8 · History that used to be in the code comments

Moved here in December 2026, when the comments in `glsl/shapes/` were cut down
to what the code does. By file:

- **`ops/carve.glsl`.** The carving field is fixed to the sphere lattice. An
  idea not built: let `carve()` take a distance field from the caller (`by:`),
  declared with a Lipschitz constant. Wait for a second carving field.
- **`variety.glsl`.** `varietyShell` once read `abs(dist + inner) - inner -
  outer`, which reached `2*inner + outer` inward, twice the stated inner
  thickness. It now matches what the generator's `shell()` emits.
- **The platonic solids.** `size` was the inradius until September 2026. A
  regular tetrahedron's circumradius is three inradii, so in a line-up it
  dwarfed the others; `size` became the circumradius for all four.
- **`icosahedron.glsl`, `dodecahedron.glsl`.** Rewritten in the port. The old
  pair used the `fGDF` macros of `objects/basic/gdf.glsl` and was locked to one
  size. The ratio 1.2584086 between circumradius and inradius is the same for
  both solids, and was checked to seven places.
- **`tetrahedron.glsl`.** Rewritten in September 2026. The ported version was a
  tapered max form, too tall to be regular, and overstated distance by 3%.
- **`octahedron.glsl`.** The old file was locked to one size and had a far-field
  cull inside the distance function (`if(length(p) > 1.) return length(p) -
  0.9;`). That was a bound in the wrong place; it became `octahedronBound`,
  which is exact.
- **`doubleCone.glsl`.** The old file fixed a 45° half-angle and a height of 2,
  with the waist at y = 1. It now has parameters and is centred.
- **`cylinder.glsl`.** The rounding adds to the height but not the radius. That
  is inherited and kept because the glassware is built on it. `cylinderSlab`
  and `cylinderDistance` stay separate because merging them would change every
  bound that uses the slab.
- **`fractals/apollonianGasket.glsl`.** The old scene saved `foldOffset` 0.877,
  where 98% of the ball reads as solid, so the port rendered a smooth sphere.
  Two earlier diagnoses blamed the epsilon and then the estimate; the cause
  was the value. The final distance was also missing a division by `radius`.
  The bound was added in the port.
- **`fractals/breathe.glsl`.** Its own `br_pR`, `br_smin` and `br_smax` were
  the tracer's `rot2`, `smin` and `smax` exactly, and were removed. A first
  bound read the ellipsoid as a container and derived |p| <= 0.29, which hid
  almost the whole shape; the ellipsoid is a hollow. A bound would have to be
  measured.
- **`fractals/kleinian.glsl`.** The correction for the sphere inversion used R
  where R² belongs. That is safe for R < 1, which all the presets use (0.8),
  but for R > 1 it overstepped by up to a factor R and left holes
  (kleinianSpiral's knob reaches 3). It is now `max(R, R²)`: the old value at
  R <= 1 and the true one above.
- **`fractals/menger.glsl`, `models/kleinBottle.glsl`.** The old files divided
  p by `size` and did not scale the distance back, so for size < 1 the march
  could overstep. Fixed in the port. Menger's own box is kept, not replaced
  by the exact one, because the estimate is tuned to it.
- **`models/kleinBottle.glsl`.** The side handle's term changes up to 1.545
  times as fast as distance (measured; the script it cited, `audit/distance/klein.mjs`,
  is no longer in the repository). With only
  the overall 0.8 the bottle was at 1.24 and a relaxed march could step through
  a thin wall. Scaling that one term by 0.8 as well brings it to 0.99.
- **`tilings/cubeGrid.glsl`.** The block was once centred on the origin, which
  cut the outermost bars in half lengthwise. It is now cut on cell walls,
  centred half a cell off the origin.
- **`tilings/hyperbolicHoneycomb.glsl`.** `hc_toEuclid` once converted only
  distances outside a surface and returned the raw hyperbolic depth inside.
  Near the boundary that is 1/z times too deep, and about 0.45% of paths per
  frame passed through thin tubes. Below z = 0 the function once returned
  +1e6, so a step that landed under the floor went through it.
- **`models/hypCoxCube.glsl`.** The old file called the parameter "the number
  of cubes fitting around a vertex", which would put the hyperbolic cases at
  dihedral > 4, where the formula has no real solution. The description and
  the formula disagree; the maths was carried over unchanged. Open. Its
  hollow uses a hard max and the dodecahedron's a smooth one, as in the
  originals.
- **`models/hypDod.glsl`.** The old file normalized with 1.618 in place of phi,
  tilting each face by about 8e-6. The port uses exact phi.
- **`models/polytope4D.glsl`.** The old file had two materials and a custom
  `setData`; now it is one region and `partData` says vertex or edge. The old
  fixed bound `length(p) - 2.4` clipped the figure at some spins: for the
  hypercube at vertexRad 0.15 the extent runs from 1.25 at spin -45 to 3.76 at
  spin 0. The spin was a mat3 and is now an axis and an angle.
- **`models/trefoil.glsl`.** The old bound was 1.9*size; the knot was measured
  (4M samples) to reach 0.677*size, so it is now 0.80. A rotation matrix was
  replaced by the equal axis swizzle.
- **`models/bunny.glsl`.** The guard's distance is scaled by `size`; without
  that it overstepped for size < 1.
- **`varieties/`.** `barthDecic`: the earlier hand-written version squared the
  (2 - φ) coefficient in the last factor and rendered wrongly; the published
  form does not. `sarti`: the dodecic was once its own file, `sarti12.glsl`.
  `escudero`: the reference's `Escudero9_2` is a hand-written affine patch and
  is skipped, since the generator derives the patch. `togliatti`: the
  reference's third variant differs by an overall factor and is skipped.
