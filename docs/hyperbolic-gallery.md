# Hyperbolic geometry

[Collection plan](math-photography.md) · [Geometry and shader reference](reflections-and-poincare.md)

Proposals for individual photographs. **Archive** means we can start with an
existing composition. **Library** means a new arrangement of available
geometry. **Shader** means there is a particular calculation to implement
and test. All the photographs use Euclidean light and cameras looking at
models of hyperbolic geometry, including the views from inside.

## Tiling review

Read the [photographic brief](math-photography.md#before-making-another-photograph)
first. The Math gallery includes the walnut disk, glass checkerboard, the
fundamental triangle for the weave, Ford spheres and the right-angled dodecahedron.
Four honeycomb views and four architectural photographs share a section on hyperbolic 3-space. The review notes also cover
studies outside that selection. Run `npm run dev castGlass` or substitute any scene
name below. Local comparisons are in `render-tests/tilings/` when available.

| Scene | Review and open questions |
| --- | --- |
| [mosaicBands](../scenes/mosaicBands/src/scene.js) | Reflected strips fit the floor better than the disk or upper half-plane. Smaller tiles requested. Compare {5,4} with {6,4} and switch off the triangular subdivisions to judge the polygons alone. [mosaicDisk](../scenes/mosaicDisk/src/scene.js) and [mosaicHalfPlane](../scenes/mosaicHalfPlane/src/scene.js) are comparison studies. |
| [walnutTiling](../scenes/walnutTiling/src/scene.js) | Preferred over [limestoneTiling](../scenes/limestoneTiling/src/scene.js). Brass follows geodesics in {5,4}. Keep the whole carving in frame and the grain visible on the recesses and front edge. |
| [bronzeScreen](../scenes/bronzeScreen/src/scene.js) | Provisional. The (2,3,7) shadow is promising. Keep the raised opening, plain plaster and slate. The wood panelling distracted from the geometry. |
| [stainedGlass](../scenes/stainedGlass/src/scene.js) | Keep the {8,3} geometry. Check how much of the ornament and colour is necessary to read the octagons at gallery size. |
| [castGlass](../scenes/castGlass/src/scene.js) | Default is the upright {4,6} checkerboard in teal and amber, with caustics on tan stoneware. Keep the whole disk visible. The earlier {4,5} single tint is still available. |
| [fordSpheres](../scenes/fordSpheres/src/scene.js) | Porcelain Ford spheres on the open unit interval. The denominator cutoff defaults to 22. Toggle the endpoint spheres for the closed interval. |
| [interwovenCircles](../scenes/interwovenCircles/src/scene.js) | Open with [weaveDomain](../scenes/weaveDomain/src/scene.js). Two glass reflection triangles at 1.5× show a complete crossing with rounded wire ends. Disable “Reflect across curved side” for a single chamber. Follow with the full disk and crossing detail. |
| [convexMirrors](../scenes/convexMirrors/src/scene.js) | Study of {7,3} in silver. Each heptagon clips a convex paraboloid. Follow the narrowing reflections across the rows toward the rim. |

For {4,5} the angle of each square is 72 degrees. The conformal disk
preserves those angles. A near-normal camera view minimizes perspective
distortion. At zero translation a vertex sits at the origin for either
tiling. With **Two glass colours** enabled, {4,5} colours whole squares
by the hyperbolic distance of their centres from a reference square.
Five squares make an odd cycle around a vertex, so two neighbours must
share a colour. Set **Squares per vertex** to six for a true checkerboard.
Count crossings of polygon sides only. Reflections within a square
preserve its tint.
The glass is a finite cut with small gaps and rounded corners.

For the caustic study, the small light on the left sends light through
the glass onto the existing tan stoneware finish. A black flag near
the lamp reduces spill. Try **Wall distance** between 0.36 and 0.74 to see the patches spread
out. Allow time for the refracted paths to accumulate. The [sampling
notes](light-sampling-deferred.md) explain why these converge slowly.
Compare the original studio lighting and the caustics with the same
criterion. Can you still follow the squares around the central vertex?

### Further tiling proposals

Choose the next subject together. A useful first test for each is whether
the mathematics still reads with a single neutral finish.

- **{6,4} circles**. Test rendered with real interlacing.
- **{7,3} and {3,7}**. Test the dual networks with one common fold.
- **Farey tessellation and Ford circles**. New work. Use an ideal
  triangle fold or a finite set of geodesic arcs with a resolution limit.
  The finite-order triangle preset cannot represent an ideal corner.
- **Circle packings**. Start with incircles of regular polygons. Test
  tangencies across mirrors before adding a material.
- **The punctured disk**. Needs a parabolic period of an upper half-plane
  pattern compatible with the exponential map. Still unresolved.
- **Geodesic strapwork and filigree**. Explore a moving crossing angle.
  Keep the crossing construction visible and the materials simple.

## Tilings of the hyperbolic plane

- **The {5,4} tiling in the disk and band** · Library. A circular inset
  and a long narrow frieze cut into the same pale limestone wall. Put one
  deep red pentagon in each, surrounded by five dark neighbours. Slide it
  far enough from centre that the same pentagon is visibly different in
  the two models. Try a single oblique photograph with the band extending
  past both edges of the frame. Keep the engraving shallow enough to catch
  a stripe of sunlight.
- **The (2,3,7) reflection triangles** · Archive. Start with
  [triangleTiling](../scenes/triangleTiling/src/scene.js). Opposite
  reflection parities get different finishes, polished and honed, on the
  same dark stone. Place the reflection of a long window across the disk.
  Four, six and fourteen triangles meet at the three kinds of corner.
  Try this as a close crop around a fourteenfold junction.
- **The {6,4} circle pattern** · [Test shader](../scenes/interwovenCircles/src/weave.glsl).
  Each hexagon carries a circle slightly larger than its incircle. It crosses
  each of six neighbours twice. The painted crossings in
  [silkRings](../scenes/silkRings/src/rings.glsl) now have physical clearance.
  Reflection parity alternates the lift. The disk scale shrinks both wire
  thickness and height toward the rim, trimmed at radius 0.994.
  Detail camera target (0.405, 0, 0), distance and focus 1.78, azimuth 16°,
  elevation 49°, aperture 0.021.
- **The {7,3} tiling and its dual {3,7}** · Shader. Use the two sides of
  the same reflection chamber that trace primal and dual edges. Pierce
  the heptagons in porcelain and set the triangular network in thin wire
  above it. Look through a single large heptagon to see the seven spokes.
  Check that both layers share the same fold and a common centre.

The archive [disk](../scenes/poincareDisk/src/scene.js) starts at {7,4}
and the [band](../scenes/poincareBand/src/scene.js) at {5,4}. For the
pair, share the symbol, slide and face material. Test a small threshold on
`tileData.z` for the central tile in pattern coordinates, then test the
first ring against the adjacent centre distance. The [fold](../glsl/library/math/hyperbolicPlane.glsl)
tracks distance from the original centre. It does not assign a unique
index to every tile.

## Geodesics and isometries

- **A common perpendicular** · Library. Two disjoint geodesics in one
  plane and their shortest joining segment. Choose a diameter for the
  perpendicular and two geodesics symmetric across that diameter
  individually, crossing it at different points. Use ideal tubes and one
  finite capsule. Give the two arcs the weight of cast iron and keep the
  short joining piece bright. Frame the gap tightly.
- **Equal steps along a geodesic** · Library. Translate the same
  hyperbolic ball repeatedly in both directions. Move the axis off the
  centre of the model so the row bends. Aim for a suspended arc of
  nearly touching milky glass spheres with two clearly separated ends.
  A single softbox reflected in every sphere should show the change in
  Euclidean scale. Leave the model boundary invisible.
- **A loxodromic orbit** · Shader. Start with a point off a diameter.
  Combine a fixed translation along the diameter with a fixed rotation
  about it. Generate a finite run of positive and negative iterates and
  join consecutive points by geodesic capsules. Try a second orbit with
  a different angular offset and short connecting rungs. Photograph
  down the axis just far enough off centre to separate the two limiting
  points. Keep this only if the twist reads distinctly from the preceding arc.

## Polyhedra

- **Right-angled dodecahedron** · [First test](../scenes/rightAngledDodecahedron/src/scene.js).
  The five vertices of the bottom face sit on walnut. Compare the solid
  at zero with a concentric spherical cut at 0.438. The gold marks only
  the cut, leaving the twelve orthogonal face spheres intact elsewhere.
  The upper limit keeps the openings clear of the original edges.
- **Ideal octahedron with six horoballs** · Archive. Keep the
  [existing photograph](../scenes/poincare/src/scene.js) as the reference
  for thin metal and jade. Try a translated view with adjacent horoballs
  just touching before considering another photograph.
- **Ideal tetrahedron cut by horospheres** · Shader. Intersect four
  oriented half-spaces and subtract four vertex horoballs. Finish the
  newly exposed horospherical triangles in a contrasting material. Look
  across one cut so the arcs on the other three are visible. Check the
  face orientations at the origin and keep the cuts disjoint.

## Honeycombs in the ball and upper half-space

- **The {5,3,4} dodecahedral honeycomb** · [Interior test](../scenes/dodecahedralHoneycomb/src/scene.js). Keep the pale ceramic ribs against dark blue. The camera looks directly
  through a pentagon. The Poincaré ball is cut at radius 0.994.
- **{4,4,3} in upper half-space** · [Test](../scenes/squareHoneycomb/src/scene.js).
  Look across the square grid toward the horizon. For the [lower view](../scenes/belowArches/src/settings.js)
  use target (0, 0.565, 0.68), elevation 2°, distance 3.1, field of view
  80° and aperture 0.003. The ideal boundary is at world height zero.
- **Cubic honeycomb {4,3,5}** · [Test](../scenes/cubicVertex/src/scene.js).
  Copper edges and porcelain vertices. Offset the camera slightly from
  the body diagonal so the edges separate in projection.
- **Ford horoballs over the Gaussian rationals** · [Math gallery](../scenes/gaussianHoroballs/src/scene.js), beside Ford spheres.
  Remove the balls based at Gaussian integers to make room for the
  camera. For a reduced fraction p/q the radius is 1/(2|q|²).
  Copper marks |q|² = 4. The default cutoff is |q|² ≤ 26.
- **Increasing radii in {4,3,5}** · Library. Three identical apparent
  ball sizes, each containing a larger region of the cubic honeycomb.
  Increase the Euclidean cutoff and scale the result inversely. Hold
  tube thickness fixed in hyperbolic units. Pick the three radii by
  looking for complete, readable squares at the front. These are metric
  balls, with partial cells at the cuts.
- **The {4,4,5} honeycomb in two models** · Library. Repeat the same
  perforated disk at face centres in both models. Make one photograph
  of the whole ball and one low panoramic view grazing the boundary
  plane. Match the prominent disk's apparent size and orientation.
  Do a plain ring test first to verify the local frame. The half-space
  cutoff is a minimum height. Matching a particular finite patch in
  both photographs would require transforming its clipping surface too.
- **[Marble section](../scenes/dodecahedralSection/src/scene.js) {5,3,5}**.
  Centre the ball on a dodecahedral cell. Remove a right-angled wedge to reveal the hollow centre. Keep the marble veining faint and gild the cuts.
- **[Dual honeycombs](../scenes/dualHoneycombs/src/dual.glsl) {5,3,4} and {4,3,5}**.
  The porcelain and gold edges are the intersections of mirror pairs
  (2,3) and (0,1) in one chamber. The interior view uses porcelain and gold radii 0.137 and 0.099.
  The exterior study used cutoff 0.805, with tube radii 0.091 and 0.036.
- **[Polar disks](../scenes/polarDisks/src/disks.glsl) {4,4,5}**.
  Each opening corresponds to a tiled disk in the upper half-space Vault. Cut the polar half-spaces of the hyperideal vertices out of a glazed
  shell. Its finite radius limits the number of openings. Carry the deep blue glaze
  down the walls of each cut so the smallest openings stay distinct. Gold on
  the inner face shows through the largest disks.
  Clear curved panes carry a {4,5} tiling of round silver rods. Set Rod radius to zero for plain glass or turn off Glass panels to see the open shell.
  The shell radius is 0.999 and its thickness is 0.0035. Compare radius 0.984 to see how the rows of openings approach each ideal cell centre.

Use the [atlas](../scenes/honeycombAtlas/src/scene.js) to scout silhouettes.
The [builder](../js/scenegen/honeycomb.js) checks whether a chosen site
is finite. In {4,4,5} the cell centre is ideal and the vertex hyperideal.
Use a face or edge. Check the boundary at final resolution for unresolved
folds and disappearing struts before increasing the visible extent.

## Architecture from reflection groups

Keep the original Twin Cities. The other three studies share geometry
with their archive scenes and have separate camera, material and lighting settings.

| Upper half-space study | Composition |
| --- | --- |
| [Twin Cities](../scenes/twinCities/src/scene.js) | Original archive view with copper and gold against blue. Preferred over the darker stone study. |
| [Honeycomb Vault](../scenes/vaultCeramic/src/scene.js) | Selected the overhead view with ivory ceramic vaults, a turquoise and navy mosaic, and gold lines. Keep the violet toggle off for the gallery render. |
| [Hexagonal Pavilion](../scenes/pavilionBronze/src/scene.js) | A higher view through ivory roofs and bronze rails. Terracotta supports stand out against the jade floor. |
| [Rose Window](../scenes/roseWindowPorcelain/src/scene.js) | Look vertically down through one opening to see a ring of smaller windows. |

### Other viewpoints to try

- **Horospheres in {3,6,4}** · Archive. In the
  [hexagonal pavilion](../scenes/hexagonalPavilion/src/pavilion.glsl)
  the roofs lie on horospheres. The current high view shows an almost
  regular hexagonal grid. Get underneath one roof, where the curved
  geodesic supports are visible. Try pale cast concrete, dark soffits
  and one shaft of warm daylight crossing several nested courts.
- **Mirror planes in {4,4,5}** · Archive. In the
  [rose window](../scenes/roseWindow/src/rose.glsl) centre the opening
  of one petal. Move close enough that only a crescent of the near
  window remains. Try a translucent white rim in deep shade, framing
  a much smaller sunlit window. Look for three distinct scales.
- **Polar planes in {5,4,5}** · Archive. In
  [Twin Cities](../scenes/twinCities/src/cities.glsl) the two families
  carry square and pentagonal ramparts. Start at one end of a bridge,
  with a single destination in view. Keep the two stones distinct.
  Reduce the shine on the bridges so the openings in the walls survive
  at thumbnail size.
- **The ideal boundary of {4,4,5}** · Shader. Use the
  [chamber floor](../scenes/chamber/src/scene.js) with the square inlay
  disabled. Its hyperideal vertices give disks tiled by {4,5}. Lift
  only the geodesic polygon edges into shallow relief, leaving the gaps
  as a continuous dark plane. Start with a material test. Real relief
  needs a conservative step near disk boundaries and a minimum visible
  feature size. A low raking light should show disks within the gaps
  without the 3D vault obscuring them.

## First test photographs

1. **{5,3,4} from inside**. Can we see one dodecahedral cell beyond
   another without drawing a bounding sphere?
2. **Disk and band**. Can we find the same pentagon twice from across
   the room?
3. **Loxodromic orbit**. Can a single isometry make a convincing
   freestanding sculpture with both ends visible?
4. **Hexagonal pavilion**. Can a low view show how the roof and arches
   meet, and still give a sense of the whole tiling?

Compare each at thumbnail size and at full resolution. If the silhouette,
the shadows and the mathematical repetition all compete, remove a layer
of decoration before adding light. Keep the atlas and multi-object
comparison scenes available as working references.
