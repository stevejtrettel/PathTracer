# Reflection polyhedra and the Poincaré ball

## Polyhedra from mirrors

Run `npm run dev polyhedra` for [three examples](../scenes/polyhedra/src/scene.js).
Import `polyhedron` and `wythoff` from `js/presets/index.js`.

```js
const body = polyhedron('cube');
const frame = polyhedron('cube', {faces: false, edges: 0.025});
const corners = polyhedron('cube', {faces: false, vertices: 0.06});
const decorated = polyhedron('cube', {faces: true, edges: true, vertices: true});
```

- `size` is the circumradius through the vertex centers, default 1.
- `faces` fills the solid, default true. Use `.shell(t)` on a faces-only
  figure for a hollow shell. As on the simpler plane-based primitives,
  the face estimate can be low outside near edges and corners.
- `edges` and `vertices` default to false. Pass true for tubes of radius
  0.025 and balls of radius 0.055, or give radii in local units. The
  radii can be knobs. Keep at least one part enabled.
- All parts share one interior. `partData` identifies the part defining the
  surface at a hit. To see balls at the joints, make them wider than the
  tubes. The figure has one bounding sphere including the decorations.

```js
const finish = enamel
    .where(glsl`partData == POLY_EDGE`, gold)
    .where(glsl`partData == POLY_VERTEX`, pearl);
```

### Moving the seed

The [shader](../glsl/library/shapes/sdf/polytopes/reflectionPolyhedron.glsl) reflects the
query into a triangular chamber. The seed is one vertex. Its reflection
across each mirror it misses gives a neighbor. In the chamber only the
first half of each such edge is visible. The three chamber rays give the
supporting plane directions.

`group: n` selects the mirrors of [n,3] with angles π/n, π/3 and π/2.
The weights are proportional to the seed's perpendicular distances
from those mirrors. A zero means the seed sits on that mirror. Changing
the ratios between positive weights changes the ratios of edge lengths.

```js
const cage = wythoff({
    group: 5, weights: [0, 1, 1],
    faces: false, edges: 0.023, vertices: 0.045,
});
```

That seed makes a truncated icosahedron. Try [0, 0.4, 1] for shorter
edges around its pentagons. The [named presets](../js/presets/polyhedra.js)
are the five Platonic solids and the eleven nonsnub Archimedean solids.

| Weights | 3 · tetrahedral | 4 · octahedral | 5 · icosahedral |
| --- | --- | --- | --- |
| 100 | tetrahedron | cube | dodecahedron |
| 001 | tetrahedron (dual) | octahedron | icosahedron |
| 010 | octahedron | cuboctahedron | icosidodecahedron |
| 110 | truncatedTetrahedron | truncatedCube | truncatedDodecahedron |
| 011 | truncatedTetrahedron (dual seed) | truncatedOctahedron | truncatedIcosahedron |
| 101 | cuboctahedron | rhombicuboctahedron | rhombicosidodecahedron |
| 111 | truncatedOctahedron | truncatedCuboctahedron | truncatedIcosidodecahedron |

The group-3 column includes equivalent figures from different chambers.
A named preset picks one orientation. Use `wythoff` for a specific seed.

## Poincaré geometry

Run `npm run dev poincare` and move the translation slider in the
[ideal octahedron example](../scenes/poincare/src/scene.js). The apparent
widths of the tubes change, while their hyperbolic radius stays fixed.

The model is the **open unit ball** of curvature −1. Points are ball
coordinates. Lengths, offsets, tube radii and depths are hyperbolic.
`cutRadius` is a Euclidean radius in (0, 1), typically 0.95 to 0.98.
It truncates geometry before the ideal boundary. The path tracer sees
these shapes along ordinary Euclidean rays.

In the plane spanned by p and a, [translation](../glsl/library/math/poincare.glsl)
is the complex quotient (p+a)/(1+conj(a)p). Keep the squared denominator
as (1+a·p)² + |a×p|². Expanding it can lose every significant digit near
the rim. For a = (0.9999,0,0), the ideal endpoint (−1,0,0) must stay fixed.
The disk and ball share the radial step formula. For a single mirror,
`hypPlaneGap` measures the Euclidean gap directly, including at the rim.

### Regular polyhedra

Run `npm run dev hyperbolicPolyhedra` for the [five figures](../scenes/hyperbolicPolyhedra/src/scene.js).
Import `hyperbolicPolyhedron` from `js/presets/index.js`. It accepts the
five Platonic names, with the same parts and materials as `polyhedron`.

```js
const idealCube = hyperbolicPolyhedron('cube', {faces: false, edges: 0.06});
const dodecahedron = hyperbolicPolyhedron('dodecahedron', {
    inradius: 0.8, faces: true, edges: 0.04, vertices: 0.08,
});
```

The inradius measures the hyperbolic distance from the center to a face.
It defaults to `'ideal'`, with all vertices at infinity. In that case
choose faces or geodesic edges. A finite vertex ball requires a finite
inradius. To decorate ideal vertices use horoballs as in the octahedron
example. The Euclidean cutoff defaults to 0.98.

The [shared chamber](../glsl/library/math/polyhedra.glsl) identifies the
nearest vertex, edge and face. In the Klein ball, the face is a plane at
distance tanh(inradius) from the origin. Divide this by the dot product
of the vertex direction and the face normal to find the vertex radius.
The ideal limit occurs when this radius reaches one. The [shader](../glsl/library/shapes/sdf/hyperbolic/hypPolyhedron.glsl)
converts finite vertices back to Poincaré coordinates and measures the
segment between two neighbors. For ideal vertices it uses their directions.

The original `hypDod` and `hypCoxCube` functions preserve their hollow-core
controls, orientations and full unit-ball clipping. They use `hypPlaneGap`
to evaluate the Euclidean gap to the nearest mirror even on the boundary.
The older cube control also supports corners beyond the ideal limit.

### Ready-made shapes

Use [these primitives](../glsl/library/shapes/sdf/hyperbolic/poincare.glsl) directly from
`lib`. The points a and b lie inside the ball. The directions u and v
name ideal points and are normalized by the JS-facing shapes.

```js
const cutRadius = 0.96;
const a = [0.3, 0, 0], b = [0, 0.4, 0];
const u = [1, 0, 0], v = [0, 1, 0];

lib.hypBall({center: a, radius: 0.4, cutRadius});
lib.hypTube({a, b, radius: 0.05, cutRadius});      // complete geodesic
lib.hypCapsule({a, b, radius: 0.05, cutRadius});   // finite segment
lib.hypIdealTube({u, v, radius: 0.05, cutRadius});
lib.horoball({direction: u, depth: 1.2, cutRadius});
lib.hypHalfSpace({direction: v, offset: 0.6, cutRadius});
```

Use distinct points for a line, distinct directions for an ideal line,
and nonzero direction vectors. Applying a normal JS transform moves the
whole ball model. To move a figure within the ball, undo its hyperbolic
translation in the distance function.

### Building a shape in GLSL

[The shared functions](../glsl/library/math/poincare.glsl) are available in
any shape or scene. Combine distances in the hyperbolic metric, then
convert once at the original point. For example, two perpendicular
planes meet along a diameter. Translating it bends it into a circular arc.

```glsl
float movedTubeDistance(vec3 p, vec3 center, float radius){
    float cut = length(p) - 0.96;
    if(length(p) >= 0.99) return cut;

    vec3 q = hypTranslate(p, -center);
    vec4 a = hypPlane(vec3(1,0,0), 0.0);
    vec4 b = hypPlane(vec3(0,1,0), 0.0);
    float d = hypEdgeDistance(q, a, b) - radius;
    return max(cut, hypToEuclidean(p, d));
}
```

Keep a margin between the cutoff and the early return. Otherwise a ray
that reaches the cutoff can see a false sphere. The Euclidean step is the
shortest gap to the hyperbolic sphere of radius |d| about p. It is a
conservative signed estimate whenever d is one in the hyperbolic metric.

| Function | Meaning |
| --- | --- |
| `hypDistance(p,q)` | Point-to-point distance |
| `hypLift(p)`, `hypProject(x)` | Ball point to unit hyperboloid and back |
| `hypPolarProduct(x,v)` | Lorentz product with the unit polar normal of an exterior Klein pole v |
| `hypTranslate(p,a)` | Translation sending the origin to a, inverted by −a |
| `hypPlane(n,h)` | Oriented plane h units along n, negative at the origin for h > 0 |
| `hypPlaneDistance(p,m)`, `hypPlaneSinh(p,m)` | Signed plane distance and its hyperbolic sine |
| `hypPlaneSide(p,m)` | Same sign, without the positive denominator |
| `hypReflect(p,m)` | Reflection in a plane, including planes through the origin |
| `hypEdgeDistance(p,m,n)` | Distance to the common line of **perpendicular** planes |
| `hypEdgeDistance(a,b,alpha)` | Distance to the common edge from two mirror products with consistent orientation and interior angle alpha |
| `hypGeodesicDistance(p,a,b)`, `hypSegmentDistance(p,a,b)` | Complete line or segment through finite points |
| `hypIdealLineDistance(p,u,v)` | Complete line between **unit** ideal directions |
| `hypHorosphereDistance(p,u,depth)` | Negative inside the horoball at unit direction u. Positive depth shrinks it |
| `hypToEuclidean(p,d)` | Signed march step in ball coordinates |

See [idealOctahedron.glsl](../glsl/library/shapes/sdf/hyperbolic/idealOctahedron.glsl)
for a single decorated cell and [hypDod.glsl](../glsl/library/shapes/sdf/hyperbolic/hypDod.glsl)
for a single right-angled dodecahedron.

## Repeating shapes in hyperbolic space

The [JS builder](../js/scenegen/honeycomb.js) supplies the finite sites.
The [Coxeter calculation](../glsl/library/math/coxeter.glsl) folds a point
into one chamber. The [shape](../glsl/library/shapes/sdf/tilings/honeycomb.glsl)
sets the skeleton widths, clip and spacing of repeated objects.

The GLSL prefixes follow the calculation. `hyp` handles hyperbolic geometry,
`coxeter` handles reflection chambers, and `honeycomb` draws the result.
For example, `coxeterSquareFold` folds the square grid. The floor and vault
use `honeycombSquareInlay` to measure the lines they draw on that grid.

Import `honeycomb` from `js/scenegen/index.js`. The three integers in [p,q,r] describe cells
with p-sided faces, q faces at each vertex of a cell, and r cells
around each edge.

```js
const net = honeycomb([5, 3, 4], {model: 'ball', cut: 0.86});
const wires = net.skeleton({edges: 0.035, vertices: 0.08});

const ring = lib.torus({ringRadius: 0.65, tubeRadius: 0.14});
const rings = net.repeat(ring, {at: 'cell'});
```

Use `wires` and `rings` as shapes in separate solids to give them different
materials. For the same layout above the boundary plane, replace the
first line with the following and aim the camera along the floor.

```js
const net = honeycomb([5, 3, 4], {model: 'halfSpace', cut: 0.05});
```

- `ball` is the default. The Euclidean cutoff radius defaults to 0.86.
  Increasing it shows more distant copies. A finite cell is centered at
  the origin. Otherwise the origin is an edge midpoint.
- `halfSpace` uses z as height above the ideal plane. The cutoff is
  a minimum height, default 0.025. Lower it to reveal finer copies.
  The [half-space scene](../scenes/honeycombHalfSpace/src/settings.js)
  includes a camera with z up. The floor is a separate object.
- In either view the camera rays are Euclidean. The repetitions are
  computed in 3D before shading, so each copy can reflect and occlude
  the others.

### Two ways to draw a honeycomb

`net.skeleton()` draws tubes of radius 0.04. Pass any nonempty selection
of the widths below to replace that default. Values are hyperbolic
lengths and can be knobs. All parts have a single interior. Use
`partData` with `choose` to color them independently.

| Width | Geometry | Material selector |
| --- | --- | --- |
| `faces` | Half-thickness of the walls | `HONEYCOMB_FACE` |
| `edges` | Radius of the edge tubes | `HONEYCOMB_EDGE` |
| `vertices` | Radius of the balls at finite vertices | `HONEYCOMB_VERTEX` |
| `cells` | Radius of the balls at finite cell centers | `HONEYCOMB_CELL` |

`net.repeat(shape, {at})` places a complete single-region shape at each
site. Choose `'chamber'` (the default), `'cell'`, `'face'`, `'edge'` or
`'vertex'`. A chamber is one small tetrahedral piece of a cell. Face
and edge sites are their centers and midpoints. Make the object in the
local unit ball. The shader clips anything beyond it, leaving room
between neighboring copies. A transform before repetition changes
the object. A transform afterwards moves the entire view.

```js
const windows = profile.polygon({sides: 6, radius: 0.7})
    .shell(0.08).extrude(0.12);
const ornaments = net.repeat(windows, {at: 'face'});
```

The shader reflects a sample into the fundamental chamber to find its
nearest site. It undoes the sequence on that site, then samples the object
in a ball centered there. This keeps asymmetric objects whole. Their axes
follow the chosen view, so rotating the objects can change the pattern
even when the sites stay fixed.

### Examples to try

- `npm run dev honeycombAtlas` has [15 symbols](../scenes/honeycombAtlas/src/scene.js).
  Read each row from left to right. The four compact ones are first.
- `npm run dev honeycombBall` compares [wires, rings and beads](../scenes/honeycombBall/src/scene.js).
- `npm run dev honeycombHalfSpace` puts [dodecahedra at face centers](../scenes/honeycombHalfSpace/src/scene.js)
  in [4,4,5], where neither cells nor vertices have a finite center.

| Atlas row | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Gold | 435 | 534 | 535 | 353 | 336 |
| Teal | 436 | 536 | 633 | 634 | 635 |
| Violet | 344 | 443 | 636 | 444 | 363 |

For example, 435 means [4,3,5]. Try exchanging p and r to see the dual.
A finite cell center needs 1/p + 1/q > 1/2. A finite vertex needs
1/q + 1/r > 1/2. At equality that site lies at infinity. The builder
rejects unavailable sites, but edges and face centers still work.

The fold has a 192-pass budget. Extreme symbols, long sightlines and
points very near the boundary can exceed the precision or iteration
budget. Start with the supplied cuts. The square grid in [4,4,r] uses
translation symmetry to shorten long half-space folds.

### Drawing inside one chamber

Run `npm run dev chamber`. In [chamber.glsl](../scenes/chamber/src/chamber.glsl)
the drawing is one joint, four bars and a quarter of a tile. The
[scene](../scenes/chamber/src/scene.js) supplies the sliders and materials.

1. **Slice** moves from the edge midpoint towards the face center.
   In the Klein ball the mirrors are flat, so a constant-z slice cuts
   out a rectangle. **Across** and **Along** pick a point in it.
   The limits keep that point inside the ball for {4,4,5}. Check them
   again if you change the symbol.
2. Reflect the point in each mirror. Draw a geodesic segment to each
   image. Each segment meets its mirror perpendicularly, so the next
   chamber continues the same curve.
3. The x and y reflections give four corners at the same Klein height.
   Thicken that plane and trim it at the bars to make the enamel.
   Set **Enamel depth** to zero for open metalwork.

**Bend view** applies two hemisphere inversions with a translation
between them. Zero restores the straight grid. Use the original sample
height in `hypHalfSpaceStep(p,d)` because the ray marches in the original view.

For a second composition try Slice 0.35, Across 0.28, Along 0.80,
Bead radius 0.078, Bar radius 0.028, Enamel depth 0, Bend view −0.35
and Lowest height 0.085.

### Tiling the ideal boundary

In half-space, `space.floor()` gives the plane z = 0 with an exact ray
intersection. The material can read `tileData` at the hit. For a bent
view pass the same horizontal vector to the floor and to `hypHalfSpaceBend`
as in [chamber](../scenes/chamber/src/scene.js).

- `tileData.x` is reflection parity, 0 or 1. A negative value means
  no disk or an unresolved fold. Use a plain base material there.
- `tileData.y` is distance to the nearest chamber triangle side.
- `tileData.z` is distance to the nearest regular polygon edge.

Both distances use the hyperbolic metric of the disk. For {p,q,r},
a hyperideal vertex gives a {q,r} tiling when 1/q + 1/r < 1/2.
A hyperideal cell center gives a {p,q} tiling when 1/p + 1/q < 1/2.
Equality gives just an ideal point. If neither inequality holds,
the floor skips the boundary fold entirely.

For the original {4,4,r} mosaic, use `space.floor({squareInlay: true})`.
This folds the grid into half a unit square after each circle inversion.
The two distances are now in that square's units. Use `tileData.x` for
the terracotta and teal checker and `tileData.y` for gold lines along all
the mirrors. A width of 0.003345 matches the original scene.

In Chamber, switch off **Floor → Original mosaic** to return to the
hyperbolic inlay. Both styles follow **Bend view**.

### Rebuilding the original honeycomb

Run `npm run dev honeycombVault` for the [vault](../scenes/shared/honeycombs/vault.glsl)
with the original camera, light and palette. Set **Panel thickness** to zero
to see how the four struts meet. Each radius can go to zero independently.
**Joint height** moves their common endpoint up the vertical line above
(0,1) in the folded square.

The original camera looks through a hemisphere inversion. That hemisphere
is already a mirror of the group. We can omit its reflection and reflect
in x instead to preserve the alternating floor colors.

After folding, put the joint at the origin of the hyperboloid. The four
rays are directions there. Project the spatial part of the sample onto
each ray. The remaining perpendicular length is the hyperbolic sine of
the distance to the ray. Directions B and D also span the violet panel.
Their cross product supplies its plane normal, so the panel follows the
struts as the joint moves.

### Three chamber studies

Run `npm run dev roseWindow` to see the [perforated face](../scenes/shared/honeycombs/rose.glsl)
of {4,4,5}. The first boost centers the face. A rotation brings the nearest
petal into view, then a second boost centers its circular opening. Try 4,
8 or 12 petals and watch the smaller windows through the center.

Run `npm run dev hexagonalPavilion` for the [triangular fold](../scenes/shared/honeycombs/pavilion.glsl)
of {3,6,4}. Pick the nearest hexagon center from the two offsets of a
rectangular grid. Fold into a 30 degree wedge and invert in a hemisphere
at the threefold corner. The roof is part of a horosphere. Set Bend view
to zero to see the straight grid, then try −0.15 to look into the courtyards.

Run `npm run dev twinCities` to explore [both polar planes](../scenes/shared/tilings/cities.glsl)
of {5,4,5}. The walls follow the duals of the two disk tilings. Slate
pentagons surround the hyperideal vertices, and ivory squares surround
the hyperideal cell centers. Vary the two rampart heights independently.

In `coxeterDisk`, x is the reflection parity (negative if unresolved).
The other components are distances to the three sides of the folded
triangle in diagram order. Use w for the polygon edges and y for their
duals. The middle side passes through the polygon center and a vertex.
The out parameter `atVertex` identifies which kind of disk contains the hit.

In Twin Cities, the gold bridges meet the slate corners flush with the
rim. Four copper spokes join each landing to the corners of its ivory
square. Set **Bridge radius** to zero to hide the bridges and spokes.
For the earlier composition, enable **Original towers**, set **Bridge
radius** to 0.022 and **Lowest height** to 0.07.

Twin Cities stops the 3D geometry at z = 0.003 by default. Below that,
the ideal boundary mosaic remains visible. Raise **Lowest height** to
0.04 for the previous cutoff and a faster preview. The hyperbolic bridge
radius corresponds to roughly z times that radius in world space, so
lowering the cutoff eventually takes the smallest bridges below the
tracer's resolution.

## The hyperbolic plane

[planeTiling.glsl](../glsl/library/shapes/sdf/tilings/planeTiling.glsl) is independent
of the H³ honeycombs. Its [JS preset](../js/presets/tilings.js) makes a
solid in the local xy plane. Rotate, scale or combine it like a primitive.

```js
import {hyperbolicTiling} from '../../../js/presets/index.js';

const disk = hyperbolicTiling([7,4], {edges: 0.025, vertices: 0.09});
const band = hyperbolicTiling([7,4], {model: 'band', length: 2.4});
const lace = hyperbolicTiling([2,3,7], {faces: false, edges: 0.01});
```

- Two orders give regular p-gons with q at each vertex. Three orders
  give the reflection triangles with angles π/p, π/q and π/r. Use
  finite integer orders with angle sum below π, taking r = 2 for polygons.
  If using integer knobs, their minima must already give hyperbolic angles.
- The unit disk and the strip of half-height 1 both stop at 0.998.
  The band shows a finite window of half-length `length`. The `slide`
  value translates the pattern by hyperbolic distance along the x axis.
  Very long bands, large shifts and high orders can exhaust float
  precision or the 160 reflections near the boundary.
- `faces` controls the backing slab. `edges` and `vertices` accept
  booleans or hyperbolic half-width and radius. Zero hides that feature.
  `depth` is the solid's half-thickness. At zero `relief` the pattern
  is flush. Edges rise by `relief` and vertices by twice that amount.
  Both height parameters are in local Euclidean units.

In a material, `tileData.x` identifies face (0), edge (1) or vertex (2).
Use `tileData.y` to alternate polygons if q is even, or triangles for
a triangle symbol. Use `tileData.z` for the distance of the tile center
from the central one and `tileData.w` for triangle parity. A two-coloring
of neighboring polygons is impossible with odd q.

The [disk and band examples](../scenes/shared/tilings/tilingStudy.js) use coloring 0 for
a solid color, 1 for alternating tiles, 2 for radial shading and 3 for
alternating reflection triangles. The [open lattice](../scenes/triangleTiling/src/scene.js)
uses `chamberData.corners` to color the three kinds of vertices.
`chamberData.sides` gives the distances to the opposite mirrors in the same
order. Both vectors are in hyperbolic units.

### Drawing directly in H²

The [plane library](../glsl/library/math/hyperbolicPlane.glsl) is available
in scene GLSL. For a regular {7,4} tiling, fold into one triangle and
measure two distances there.

```glsl
vec3 p = h2Disk(uv);
H2Triangle t = h2Triangle(7,4,2);
p = h2Fold(p,t);

float edge = h2LineDistance(p,t.a);
float vertex = h2PointDistance(p,t.B);
```

Replace `h2Disk(uv)` with `h2Band(uv)` for the strip. Both return points
on the same hyperboloid. The disk takes |uv| < 1 and the band takes
|uv.y| < 1. Use `h2TranslateX(p,s)` to move along the horizontal axis
by hyperbolic distance s.

The uppercase letters are points. Each lowercase letter is the mirror
opposite that point. In this example A is the heptagon center, B a
vertex and C an edge midpoint. Reflecting across b or c stays inside
the heptagon. Crossing a takes us to the next heptagon.

To draw your own mirror through distinct points P and Q, use
`vec3 n = h2Line(P,Q);`. Then `h2Reflect(p,n)` reflects p across it.
For two distinct mirrors meeting inside the disk, `h2Intersection(a,b)`
returns their intersection. All distances are hyperbolic. See
[`h2DiskStep` and `h2BandStep`](../glsl/library/math/hyperbolicPlane.glsl)
for converting a clearance to a Euclidean ray step in the original chart.

### Drawing a motif inside one triangle

[Star Screen](../scenes/starScreen/src/star.glsl) joins a point on mirror
c to C with one geodesic. The point on c controls the depth of each
notch. C is shared with the next polygon, so tips meet in pairs. To cut
a strip out of the disk, subtract its half-width from the line distance
and use `h2DiskStep(uv,d)` before intersecting with the slab. Pass the
original disk coordinates to this function, even after folding the point.

[Silk Rings](../scenes/silkRings/src/rings.glsl) draws two arcs in a
triangle of the {6,4} tiling. The first is centered on A and the second
on its reflection across a. The radius exceeds the inradius just enough
for adjacent rings to cross twice. The shader uses two different counts
from `h2Fold` to paint the weave.

- Crossing a swaps the local and neighboring circles. The number of
  crossings of a modulo two tells us which color belongs to each.
- Every reflection changes parity. At a, parity changes together with
  the circle names, preserving the upper ribbon. At b, between the two
  intersections, parity changes alone and reverses their order.

The weave only affects the material. The screen evaluates its pattern
during ray marching, so the openings cast shadows.
