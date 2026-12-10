# The shape library

`glsl/shapes/` is the library scenes draw their shapes from. This file says
how it is organised, how a shape file is written, and what is worth knowing
about particular files. Using a shape in a scene:
[scene-authoring.md](scene-authoring.md) §3. How the generator reads these
files: [generator.md](generator.md) §5.

The library was moved here from an older one (`glsl/objects/`) in the summer
of 2026. The plan for that move, stage by stage, is
[history/shape-library-migration.md](history/shape-library-migration.md).

---

## 1 · Two layers, one rule

The library splits on a line that is already there in the code, but was never
named:

- **Vocabulary** — the operators (`opSmoothUnion`, `opRepLim`, `opCarveFbm`) and
  the handful of primitives used *all the time*: `box`, `cylinder`, `cone`,
  `torus` (called by the library's own content files, so they must always be
  available), plus `sphere` and `plane` (in nearly every scene).
- **Content** — a named thing you put in a scene: a gem, a Kleinian limit set, a
  hyperbolic honeycomb, a variety. **And the occasional primitives**: the
  platonic solids, `boxFrame`, `capsule`, `ellipsoid`, `doubleCone`, `triangle`.
  A dodecahedron is a primitive by taxonomy, but nothing is built from one and
  few scenes want one, so every shader should not pay for it.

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
annotation, no import statement, no topological sort. An author writes a file
and calls any primitive or operator.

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

**A shape kept beside a scene is the one thing that may call content**
(`shapes(source)`, December 2026): a scene's own glass may be built on the
library's bottle. The generator finds the library files it needs by looking
in that one file for names the library defines. This is a scan of the kind
rejected above, but a far smaller one: it reads a single file and follows
nothing, because library files still never call each other.

---

## 2 · The tree

```
glsl/shapes/
  _vocabulary.glsl        the definition of what is always compiled: its
                          #include list is what the tracer compiles and what
                          the generator reads to know what not to paste in
                          again, so the two cannot drift

  primitives/     exact closed forms
                  always compiled:  box sphere plane cylinder cone torus
                  on demand:        triangle capsule ellipsoid boxFrame line
                                    doubleCone tetrahedron octahedron
                                    dodecahedron icosahedron

  ops/            always compiled; holds no shapes: the operators
                  smooth.glsl   opSmoothUnion / Intersect / Subtract, opSubtract, opOnion, opRound, opExtrusion
                  fold.glsl     opSym* opRep opRepLim opRadial* opElongate opTwist opRevolution
                  carve.glsl    opCarveFbm opAccreteFbm
                  curve.glsl    opCurveTube

  models/         on demand    gem bottle bottleTorus cocktailGlass pint trefoil
                               kleinBottle bunny hypDod hypCoxCube polytope4D
  fractals/       on demand    apollonian apollonianGasket kleinian menger breathe
  tilings/        on demand    hyperbolicHoneycomb cubeGrid
  environments/   on demand    room
  vendor/         on demand    26 models from elsewhere (§5)
  varieties/      formulas, not shapes: see varieties.md
  variety.glsl    the distance estimate every variety uses
```

A folder says **what the mathematics is**: `primitives/` is exact closed
forms; `fractals/` is escape-time estimates; `tilings/` is periodic or
endless structures; `models/` is named objects written by hand;
`environments/` is for a shape whose solid is the *outside*.

A shape's name is its own everywhere, so a scene writes `lib.torus` whatever
folder the file is in. Two shapes with one name are refused when the library
loads.

---

## 3 · What a shape file holds

A shape file is plain GLSL. The generator learns what it offers from the
names of its functions; there is no other description to keep in step.

```glsl
// a shape. p is in the shape's own coordinates
float gemDistance(vec3 p, float size){ ... }

// optional: something cheaper that never overestimates the distance
float gemBound(vec3 p, float size){ ... }

// optional: an exact ray intersection, in world coordinates
float sphereTrace(Vector tv, vec3 centre, float radius){ ... }

// optional: something a material may ask about a point (which face, which cell)
int roomFaceData(vec3 q, vec3 halfSize){ ... }

// a shape with several regions: one call computes them all
void filledBottleDistance(vec3 p, float baseRadius, float baseHeight, float fill,
                          out float glass, out float liquid){ ... }
```

| name | is |
|---|---|
| `<name>Distance(vec3 p, ...)` | a shape. Returning `float`, it has one region; returning `void` with an `out float` each, several |
| `<name>Bound(vec3 p, ...)` | its bound |
| `<name>Trace(Vector tv, vec3 centre, ...)` | its exact intersection |
| `<name><Something>Data(vec3 q, ...)` | something a material may read, under the name `somethingData` ([shape-data.md](shape-data.md)) |
| `op<Verb>(...)` | an operator. In `ops/` only |
| `<name>_helper(...)` | private to its file |

- The parameters of `Bound`, `Trace` and `Data` must be among those of
  `Distance`. That is how the generator can call each with the object's own
  numbers.
- The regions of a shape are listed inner to outer, like the objects of a
  scene. The first owns a wall two of them share.
- A file may hold several shapes. `bottle.glsl` offers `bottle` and
  `filledBottle`.
- Any other function in the file is a helper. A function named `...Distance`
  whose first parameter is not a point (`varietyDistance(vec4 data, ...)`) is
  one too.
- A parameter is a `float`, an `int` or a vector. A scene gives each by name.

`glsl/tracer/` is the tracer and is always compiled; it owns `smin`, `smax`,
the rotations and the noise. A shape file may call the tracer. The tracer
never calls a shape file.

**`cylinderSlab` is not the cylinder.** It returns `max(radial, axial)`,
which is exact inside and an underestimate outside the rim; `cylinderDistance`
is the exact rounded cylinder. Both are safe as bounds, but they give
different numbers, and the glassware's bounds are built on the slab.

---

## 4 · Adding a shape

Write one file:

```glsl
//----------------------------------------------------------------------------
// WIDGET: what it is, what the parameters mean, and any mathematics worth knowing.
//----------------------------------------------------------------------------

//helpers private to the file carry its name
float widget_lobe(vec3 q, float k){ ... }

// p is in the widget's own coordinates (origin at ...)
float widgetDistance(vec3 p, float size, float twist){
    return opSmoothUnion(widget_lobe(p, twist), cylinderDistance(p, size, 1.0, 0.05), 0.1);
}

//optional: a bound. its parameters are among Distance's
float widgetBound(vec3 p, float size){ return length(p) - 1.4*size; }
```

Put it in the folder that matches what it is. That is all:
`lib.widget({size, twist})` exists, a misspelled parameter is refused with the
real names, and any primitive or operator may be called with no declaration.

A shape for one scene is the same file in the scene's `src/` folder
([scene-authoring.md](scene-authoring.md) §4).

Every shape should have a scene, so it is render-tested and not left
unexercised. The vendor models mostly have none, by choice.

---

## 5 · Worth knowing about particular files

**The vendor models** (`vendor/`, 26 of them) came from a collection written
to be compiled one at a time. Two things were carried over and not fixed:

- *Their bounds are guesses.* The collection said only "most models are
  within 1.5", so each has a bounding sphere of `2.2*size` (`3.5*size` for
  `pixarMike` and `serpinski`), large on purpose: too tight cuts a visible
  hole, too loose only costs steps. Tighten one by eye when it gets a scene.
- *Their private names collide.* 33 names are shared by two or more files
  (`RotMat` in ten, `sdBox` in nine). So two vendor models in one scene may
  not compile. One at a time is fine.

**`bunny`** has a guard inside its distance
(`if(length(p) > 1.) return size*(length(p) - .8);`). It is not a bound: the
distance is not valid outside that ball, so a `bunnyBound` would still let it
paint garbage in the margin.

**`breathe`** has no bound, on purpose. The ellipsoid in its estimate is a
hollow taken out of the middle, not a container, so a bound made from it hid
the shape. Its reach comes from the escape of the iteration and would have to
be measured.

**The cubic surface** (`scenes/cubicSurface`, `cubicPlane`, `cubic`) is not
in the library and is not a variety. A general cubic's twenty coefficients
are data written by another program. Each scene keeps its shape in files of
its own, where one evaluation of the polynomial feeds every region (the
surface, its lines, the ring).

---

## 6 · Open

- **Is the taxonomy right?** `environments/` holds one file. Folding it into
  `models/` is cheap, since a folder is not part of a name.
- **`polytopes`** beyond the regular 4-polytopes: needs a design.
- **`hypCoxCube`**: the old file's description of its parameter and its
  formula disagree; the mathematics was carried over unchanged (§7).

## 7 · History that used to be in the code comments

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
