# Math gallery · proposed subjects and rendering methods

[Math gallery record](math-gallery.md) · [Gallery plan](history/gallery-plan.md) · [Current selection](../scripts/gallery.mjs)

## Before making another photograph

Start with the [classical portraits](math-gallery.md#classical-portraits).
Look at the finished images in `docs/gallery/`. The earlier contact sheets
in `render-tests/` include discarded compositions.

The brief is **photographic, professional, simple, mathematics first**.
Name the object plainly. Decide which mathematical feature the eye should
find first. Check whether someone can see it without the caption. At
thumbnail size, does the feature survive the crop and the reflections?

- [Clebsch](gallery/clebschLines.jpg) uses one glaze and thin inlays
  that follow the actual lines. The stand and background are quiet.
- [Kummer](gallery/kummerNodes.jpg) uses broad reflections to describe
  the folds. The pearls pick out the nodes.
- [Barth](gallery/barthCloseup.jpg) puts the five nodes around one
  opening in focus. Crop tightly only when the crop preserves the idea.
- [Steiner](gallery/romanJade.jpg) shows how much a single window
  reflection can tell us about glass.

Start with a simple studio, one material and deliberate focus. Add a
second finish when it reveals structure. Avoid scenic backdrops, unrelated
props and ornament that competes with the mathematics. A render that
demonstrates a technique can stay a test. Review before adding it to Math.

## Current work

The [nine minimal surface scenes](minimal-surfaces.md#math-gallery-selection) are
working renders. Work has moved to [hyperbolic tilings](hyperbolic-gallery.md#tiling-review).
Both groups are outside the published selection. The scene files and
these notes are the durable record. Local review images are ignored by Git.

## Scope

The classical algebraic portraits are complete. This plan covers
eight areas. Each entry below names an object or construction. A row can
yield several photographs, and two rows can sometimes share a single scene.

**Existing** links to a scene that draws the object, including work already in
Math. **Library** means the necessary geometry or field is available.
**New** gives a specific equation, SDF or material calculation to try.
**Unresolved** identifies a missing mathematical or numerical method.
These are source-based assessments. New scenes still need render tests.

Use implicit surfaces, SDFs and distance estimators throughout. In particular,
a formula for a parametrization alone does not put a surface on this list.
For a new implicit equation, check which real branches it draws, where the
gradient vanishes and whether rays at grazing angles miss the surface.

## 1. Additional surfaces and singularities

| Subject | What to render | Support |
| --- | --- | --- |
| Klein bottle | The passage of the neck through the wall in the hollow SDF model. Also examine the distinct algebraic immersion. | Existing [hollow model](../scenes/kleinBottle/src/scene.js). Library [kleinBottle](../glsl/library/shapes/varieties/nonorientable.glsl). |
| Möbius bands | Compare the single and triple half-twist bands. Follow the boundary through the twist. | Existing [strip](../scenes/mobius/src/scene.js). Library [two polynomial models](../glsl/library/shapes/varieties/nonorientable.glsl). |
| Whitney umbrella and cross-cap | The pinch point and double curve of x² = yz². Inspect the other real branches introduced by the algebraic model. | Existing [umbrella](../scenes/whitneyUmbrella/src/scene.js). Library [crossCap](../glsl/library/shapes/varieties/nonorientable.glsl). |
| Cuspidal edge, swallowtail, elliptic and hyperbolic umbilics | Render the discriminant surfaces. For the elliptic umbilic, frame the family of shrinking deltoid sections. | Existing [cuspidal edge](../scenes/cuspidalEdge/src/scene.js), [swallowtail](../scenes/swallowtail/src/scene.js), [elliptic](../scenes/ellipticUmbilic/src/scene.js) and [hyperbolic](../scenes/hyperbolicUmbilic/src/scene.js) umbilics. Check [real critical values](varieties.md). |
| Ordinary double point and ADE singularities | Compare the two smoothings of a cone. Intersect real A, D and E surfaces with a small sphere to isolate their real links. | Existing [node](../scenes/nodeSmoothing/src/scene.js), [A](../scenes/adeA/src/scene.js), [D](../scenes/adeD/src/scene.js), [E](../scenes/adeE/src/scene.js). |
| Additional implicit surfaces | Inspect Kolibri, Ding Dong and Eistüte for distinctive singularities and useful finite cuts. | Library [polynomials](../glsl/library/shapes/varieties/singularities.glsl). |
| Elliptic fibration | Fix the height to select a fiber. Check how the real components change at singular fibers. | Library [two fields for one family](../glsl/library/shapes/varieties/elliptic.glsl). Keep the tangent version between consecutive poles. |
| Character varieties | Markoff levels across k = 4, Goldman boundary traces, and the orbit of a point under Vieta involutions. | Existing [Markoff](../scenes/markoff/src/scene.js), [Goldman](../scenes/goldman/src/scene.js), [Vieta orbit](../scenes/vietaOrbit/src/scene.js). Lower priority while moving away from cubics. |

## 2. Minimal surfaces

[Detailed minimal surface plan, equations and proposed renders](minimal-surfaces.md)

The [classical equations](../glsl/library/shapes/varieties/minimal.glsl)
and [periodic approximations](../glsl/library/shapes/varieties/periodic.glsl)
have different mathematical status. Keep that distinction in the captions.

| Subject | What to render | Support |
| --- | --- | --- |
| Catenoid | x² + y² = cosh² z. Bound the ends by two parallel planes. | Existing [catenoid and helicoid](../scenes/catenoidHelicoidStudy/src/scene.js). |
| Helicoid | x sin z − y cos z = 0. Retain the axis and both halves of each ruling. | Existing [helicoid](../scenes/catenoidHelicoidStudy/src/scene.js). |
| Scherk's first surface | exp(z) cos y = cos x. Include several periods and the vertical lines where both cosines vanish. | Existing [Scherk pair](../scenes/scherk/src/scene.js). Replace the spherical clip with a finite box for an interior view. |
| Scherk's second surface | sin z = sinh x sinh y. Show several periods along the intersection of the two asymptotic planes. | Existing [Scherk pair](../scenes/scherk/src/scene.js). Bound the hyperbolic functions. |
| Costa surface | Follow the conformal grid around the handle and out to three ends. | [Costa primitive and portrait](minimal-surfaces.md#costa-surface). |
| Enneper surface | Start with the central patch, then expand the cut to include self-intersections. | Use [`lib.enneper({size: 1})`](minimal-surfaces.md#3-enneper-surface) as a sheet. |
| Schwarz P, Schwarz D and gyroid | For each Fourier field F, inspect the interface F = 0 and the two interpenetrating regions F > 0 and F < 0. Expose the connections across adjacent cells with a plane cut. | Existing [three fields](../scenes/periodicSurfaces/src/scene.js) and [gyroid shell](../scenes/gyroid/src/scene.js). |
| Neovius, I-WP, Fischer–Koch S and Lidinoid | Compare channel openings and connectivity in a fixed number of period cells. Select individual surfaces for full-size renders. | Existing [four fields](../scenes/periodicLace/src/scene.js). |

The seven periodic fields generally have nonzero mean curvature even at
level zero. Varying their level gives other isosurfaces. It does not generate
the associate family. **Unresolved** — an implicit construction for the
catenoid–helicoid associate family and higher-genus examples.

## 3. Hyperbolic geometry

See the [photograph proposals and archive review](hyperbolic-gallery.md).

| Subject | What to render | Support |
| --- | --- | --- |
| Regular tilings of H² | The same {p,q} tiling in the Poincaré disk and band, with a shared hyperbolic translation. Start with {5,4}. | Existing [disk](../scenes/poincareDisk/src/scene.js), [band](../scenes/poincareBand/src/scene.js) and [shared controls](../scenes/shared/tilings/tilingStudy.js). A unique marker for a corresponding tile needs a separate check. |
| Hyperbolic polyhedra | Vary the inradius of the five regular polyhedra. Compare geodesic edges and faces in the ball. | Existing [five polyhedra](../scenes/hyperbolicPolyhedra/src/scene.js). |
| Ideal octahedron and horoballs | Translate the octahedron while keeping the hyperbolic tube radius fixed. Vary the six horoball neighborhoods. | Already in Math [ideal octahedron](../scenes/poincare/src/scene.js). |
| Regular honeycombs in H³ | Isolate {5,3,4}, {4,3,5} and {3,5,3}. Compare an edge skeleton with a repeated object at cell centers. | Existing [ball models](../scenes/honeycombBall/src/scene.js). |
| Ball and upper half-space models | Use the same {4,4,5} symbol and the same repeated shape in both. Compare how cells accumulate at the boundary. | Library [honeycomb](../js/scenegen/honeycomb.js) and existing [half-space example](../scenes/honeycombHalfSpace/src/scene.js). The two cut parameters have different meanings. |
| Coxeter reflections in {4,4,5} | Repeat a joint, geodesic rays and a panel, or a perforated disk in a mirror plane. | Existing [vault](../scenes/shared/honeycombs/vault.glsl) and [rose window](../scenes/shared/honeycombs/rose.glsl). Two applications of the same group. |

A moving radial cut exposes progressively more cells. Counting layers by
adjacency would require extra cell data. Keep that distinction explicit.

## 4. Conformal maps, complex functions and Riemann surfaces

A mapped grid is a material on a plane or sphere. A graph of a real component
is a surface in three-space. A multivalued function requires keeping track of
which sheets survive the projection. Plan examples of each.

| Subject | What to render | Support |
| --- | --- | --- |
| Inversion | Invert a cubic lattice and a torus. Move the center through the original geometry. | Existing [lattice](../scenes/invertedLattice/src/scene.js) and [torus](../scenes/invertedTorus/src/scene.js). |
| Möbius transformations | Pull a grid of lines and circles back under (az+b)/(cz+d), with ad−bc nonzero. | New material using [complex arithmetic](../glsl/library/math/complex.glsl). Implement division by conjugation and exclude the pole. |
| Exponential and logarithm | Draw rectangular grid lines in log coordinates on an annulus. The two families become concentric circles and radial rays. | New material using log of radius and periodic phase. |
| Joukowski map | Pull back a Cartesian grid by z + 1/z outside the unit circle. Examine the grid near ±1. | New material on a plane. Exclude the critical points when describing conformality. |
| Mercator projection | Apply a grid in longitude and atanh of normalized height to the unit sphere. | New material. Bound the latitude before the lines become unresolved. |
| Graph of Re(z³) | The monkey saddle h = x³ − 3xy². Mark the curves of constant Im(z³) on it. | New polynomial and material field 3x²y − y³. |
| Riemann surface of log z | Project to (x,y,Im log z). One turn raises the height by 2π. | Library helicoid with a half-plane condition at each height, derived below. |
| Riemann surface of log((z−a)/(z+a)) | Opposite winding around a zero and a pole. A loop enclosing both produces no net change of height. | In Math [full portrait](../scenes/logarithm/src/scene.js) and [close-up](../scenes/logarithmDetail/src/scene.js). See the equation below. |
| Riemann surface of √z | Project w² = z to (x,y,Re w). Separate the actual branch point from the apparent double curve of the projection. | In Math [squareRoot](../scenes/squareRoot/src/scene.js). The shader evaluates the two roots directly. See the polynomial check below. |
| Quadratic iteration and Newton's method | Julia sets as a parameter varies with height, and Newton basins on the Riemann sphere. | Existing [Julia stack](../scenes/juliaStack/src/scene.js), [Newton basins](../scenes/newtonBasins/src/scene.js) and [other dynamics scenes](complex-dynamics.md). These are iteration examples, separate from the covering surfaces. |

### Implicit equations for the logarithms

Let z = x + iy and let h be the imaginary part of the multivalued logarithm.
For log z take A = x, B = y. For log((z−a)/(z+a)) with a > 0, multiply
the argument by the positive real factor |z+a|² away from the pole.
Then A = x²+y²−a² and B = 2ay. In both cases use

    B cos h − A sin h = 0
    A cos h + B sin h > 0

The inequality removes the extra solutions shifted by π. Exclude small
cylinders around the zero and pole and bound the height. For the ratio,
check that x > a, y = 0 gives h = 2πk and that z = 0 gives h = (2k+1)π.

The two logarithm studies use z = p.x − i p.z in local coordinates
and p.y = pitch (h − π), so the bridge at z = 0 passes through the origin.
The [shader](../scenes/shared/covers/logarithm.glsl) measures the angle to
the positive ray after rotating A + iB by −h. A fixed vertical half-width
gives a glass volume around the sheet. The marcher uses a local gradient
estimate. The gold follows the cuts around ±a, along the Cassini oval
|z−a||z+a| = a² + 0.41, and at the ends of the finite height interval.
Changing the pitch changes the number of turns within the crop.

### Implicit equation for the square root

Write w = h + iv. Eliminate v from x = h²−v² and y = 2hv to obtain

    4h⁴ − 4xh² − y² = 0
    h² ≥ x

The inequality removes the spurious positive x-axis at h = y = 0.
Above the negative real axis the two values of v project to the same
height. Check the march there. The branch point is at the origin.

### Gold coordinate grids

Run `npm run dev squareRoot`, `cubeRoot`, `ellipticRoot` or `logarithm`.
Math includes the square root, cube root, two logarithm views, ellipticRoot and the immersive threefoldWide scene. The full portrait is available separately with `npm run dev threefoldCover`. The [root shader](../scenes/shared/covers/complexSheets.glsl)
evaluates all roots of wⁿ = P(z). Height is Re w except on the threefold cover, which uses Im w.
Gold beads mark finite branch points. The [glass studio portraits](../scenes/shared/covers/complexSheets.js)
give the sheets a vertical thickness. Overlapping parts of the projection
fuse in the glass. Near branch points the marcher uses a local slope estimate.

| Scene | Equation | What to follow |
| --- | --- | --- |
| [squareRoot](../scenes/squareRoot/src/scene.js) | w² = z | A straight grid line in w projects to a parabola in z, or a ray for an axis. A turn about zero exchanges the two roots. |
| [cubeRoot](../scenes/cubeRoot/src/scene.js) | w³ = z | Three turns about zero bring a root back to its starting value. The polar grid has 24 spokes in w. |
| [ellipticRoot](../scenes/ellipticRoot/src/scene.js) | w² = z³ − 1 | The three cube roots of unity are the finite branch points over z. At z = 0, w = ±i. The star in the inlay comes from the critical point of the w coordinate on each sheet. |
| [threefoldCover](../scenes/threefoldCover/src/scene.js) | w³ = z² − 1 | At z = 0 the three imaginary parts are 0 and ±√3/2. Follow the sheets between the two gold beads at ±1. The compact curve has genus one. |
| [threefoldWide](../scenes/threefoldWide/src/scene.js) | w³ = z² − 1 | Same camera as threefoldCover. **Radius in z** extends the domain from 1.52 to 7.5, bringing the near sheet across the left branch point. |
| [hyperelliptic](../scenes/hyperelliptic/src/scene.js) | w² = z⁵ − 1 | Five finite branch points and one at infinity give genus two. The grid tapers by |dw/dz| near zero. Try **Offset rectangular grid** to shift the central rays away from zero. At z = 0 the inlay widens around w = ±i. |

On the root scenes, **Use input z** moves the grid from w to z. **Polar grid** switches from
real and imaginary coordinates to modulus and argument. The inlay uses
the root nearest the hit height. At projected crossings the coincident
roots are reflections across the real axis (imaginary axis for the threefold cover). The grid respects that symmetry.
The grid is drawn on the glass faces, so refraction can shift the far lines.

For [inverseSine](../scenes/inverseSine/src/scene.js), write z = sin(u + iv).
Then |z ± 1| = cosh v ± sin u. The [shader](../scenes/inverseSine/src/sine.glsl)
recovers |v| and folds the height into the appropriate half-period to
select u. It shows a finite portion of an infinite surface. The grid
projects to confocal ellipses and hyperbolas with foci ±1.

On the logarithm the grid uses the log modulus and argument of the ratio.
**Intervals per turn** gives the number of cells in 2π. The [close-up](../scenes/logarithmDetail/src/scene.js)
uses the same grid as the full view. Set **Grid width** to zero to hide it.

## 5. Kleinian groups and limit sets

The cyclic spiral, the rank-two group and Kleinian Dawn are in Math. Schottky Tides and Inside a Schottky disk remain available as separate studies. See the [rank-two and spatial inversion studies](schottky-inversions.md). Run `npm run dev` with the scene name.

- [schottkyTide](../scenes/schottkyTide/src/tide.glsl) pairs four disjoint disks centered at ±½ and ±3/2 with common radius r < ½. The map at c is z ↦ −c + r² exp(iθ)/(z − c). Use θ for the outer pair and −θ for the inner pair. The map at −c is the inverse. The two colors track the images of the planes y = ±r under nonempty reduced words. Try **Twist** near π and reduce **Word length** to watch the tips recede. The photograph shows two ends of the sphere orbit. Its accumulation points belong to the limit set.
- [Schottky spirals](../scenes/shared/schottky/spiral.glsl) and [selected two-spiral view](../scenes/schottkySpiralDetail/src/settings.js) show the two sphere orbits of a cyclic group. Conjugate w ↦ 0.917 exp(0.375i) w by M(w) = (w − 1)/(w + 1). Before conjugation the seed spheres are centered at ±i. After conjugation the fixed points are ±1. The two spirals trace the orbits, while the limit set consists of just the two fixed points.
- [kleinianDawn](../scenes/kleinianDawn/src/scene.js) uses the original [seahorse](../scenes/kleinianSeahorse/src/scene.js) fold and slice. In the [wide shot](../scenes/kleinianDawn/src/settings.js) the lens moves slightly left and up. The near curl is in focus at 1.566 units. The same orbit recedes behind it. Gold marks points whose minimum folded y falls below 0.014. Teal enamel varies continuously over the remaining surface.
- [kleinianOpal](../scenes/kleinianOpal/src/scene.js) is an unlisted study of the spiral box with Klein R = 1.965295 and Klein I = 0.0182628. The [camera](../scenes/kleinianOpal/src/settings.js) looks across successive turns close to the inversion center. The whole orbit is scaled by 20 for the marcher. The teal surface is opaque with a faint emissive tint, and the gold follows the orbit trap. **Warm backlight** changes only the background light.

The earlier Kleinian scenes share **one family of distance estimators**. It renders a finite
approximation to a sphere orbit. The limit set is where the orbit accumulates.
See the [group, generators and numerical assumptions](kleinian-limit-sets.md).

| Subject | What to render | Support |
| --- | --- | --- |
| Orbit of a generalized circle | Start with the real line and its image under B(z) = μ + 1/z. Inspect successive reflected spheres and their tangencies. | Existing [standard box](../scenes/kleinian/src/scene.js). Iteration depth limits the fold calculation. |
| Deformation of the group | Vary μ = −kleinI + i kleinR while holding the box, inversion, iteration budget and camera fixed. | Existing [controls](../scenes/kleinian/src/scene.js). Verify stability at smaller march steps. Image noise alone says nothing conclusive about discreteness. |
| Inversion of a periodic orbit | Compare the periodic arrangement with its image under an outer inversion. Move the center off the invariant plane to map the plane to a sphere. | Existing [spiral](../scenes/kleinianSpiral/src/scene.js) and [presets](../js/presets/fractals.js). |
| Planar section of the sphere orbit | Restrict to the invariant plane before the outer inversion. Compare the resulting circles with the three-dimensional orbit. | New thin slab intersection. Check the plane in the local coordinates of the chosen preset. |

[Coral](../scenes/kleinianCoral/src/scene.js), [blue glass](../scenes/kleinianLimit/src/scene.js)
and the [seahorse detail](../scenes/kleinianSeahorse/src/scene.js) are alternative
views of the same example. **Unresolved** — a general evaluator for arbitrary
Schottky generators. The existing heuristic fold cannot be assumed to work for them.

## 6. Apollonian circle and sphere packings

| Subject | What to render | Support |
| --- | --- | --- |
| Descartes configurations | For three fixed tangent circles, show the two fourth circles related by b₄′ = 2(b₁+b₂+b₃) − b₄. | Existing [Descartes seed](../scenes/descartes/src/scene.js). New selection of one replacement to isolate the pair. |
| Pappus chain | The gold spheres follow both halves of the chain between the enclosing rim and the sapphire. The packing starts at (−3,4,12,13). Turn off **Fill the gaps** to isolate the chain. | In Math [Along the Pappus chain](../scenes/pappusLace/src/scene.js). Studies [full portrait](../scenes/pappusChain/src/scene.js) and [detail](../scenes/pappusDetail/src/scene.js). See the [geometry](apollonian-packings.md#pappus-chain). |
| Apollonian gasket | Start with (−1,2,2,3). Follow successive generations in a disk and distinguish the circle boundaries from the filled disks. | Library [packing API](apollonian-packings.md) and [circle outlines](../scenes/packingRelief/src/scene.js). |
| Integral packings | Use (−3,5,8,8). Select disks by prime curvature or residue class. | Existing [prime height rule](../scenes/packingRelief/src/scene.js). New residue mask. Check visible bends against integer arithmetic before float precision is lost. |
| Strip packing | Seed (0,0,1,1) gives two parallel lines and two unit circles. Render a few periods as disks or spheres centered in the plane. | Library [strip construction](apollonian-packings.md). |
| Soddy sphere packing | Compare a finite set of replacement spheres with a plane section through the packing. | Existing [Soddy spheres](../scenes/soddyFoam/src/scene.js) and [section](../scenes/soddyLimit/src/scene.js). Distinguish selecting centers from cutting spheres. |

The scene named [apollonianGasket](../scenes/shared/packings/gasket.glsl)
uses a separate three-dimensional inversion estimator. Use the Descartes
construction for questions about integer bends and generations.

The [puzzle](../scenes/apollonianPuzzle/src/scene.js) and [enamel inlay](../scenes/apollonianEnamel/src/scene.js)
are physical realizations of the circle packing. Lifting planar disks to spheres
does not generate the three-dimensional Soddy construction.

## 7. Seifert surfaces, Milnor fibrations, knots and links

For F(z,w) = zᵐ + wⁿ on S³, distinguish the link F = 0 from the page
arg F = θ. The closure of a page has the link as boundary. The tracer
uses stereographic projection, a thickened binding and a finite viewing region.
See the [Milnor implementation](../glsl/library/shapes/sdf/topology/milnor.glsl) and [selected glass portraits and ceramic fibers](milnor-pages.md).

| Subject | What to render | Support |
| --- | --- | --- |
| Torus knots and links | Vary (p,q) and distinguish the gcd(p,q) components. | Existing [torus knots](../scenes/torusKnots/src/scene.js) and [Milnor links](../scenes/milnorLinks/src/scene.js). Check component labeling before assigning separate finishes. |
| Hopf link and annular page | F = z² + w². Show one annulus spanning the two linked circles. | Library [milnor(2,2)](../js/presets/milnor.js). |
| Trefoil Seifert surface | F = z² + w³. Render one once-punctured torus with its trefoil boundary. | Existing [open book](../scenes/openBook/src/scene.js). Use one page, phase 0.5 turns and full reach. Verify the outer clip. |
| Higher-genus pages | Try (2,5) and (3,4), with genus 2 and 3 respectively. Compare with (2,4), where the binding has two components. | Library [Milnor preset](../js/presets/milnor.js). Check for hidden handles and missed thin regions. |
| Open book decomposition | Render several phase levels of the same F meeting at a common binding. | Already in Math [trefoil open book](../scenes/openBookPage/src/scene.js). |
| Hopf fibration | Lift points on a latitude of S² to linked circles in S³. Add the base sphere and move the latitude. | In Math [loxodrome](../scenes/hopfPorcelain/src/scene.js) and [spiral cap](../scenes/hopfTangle/src/scene.js). Pair the [latitude example](../scenes/hopfFibers/src/scene.js) with its base sphere next. |
| Cables and twisted ribbons | Vary strand permutation in a cable or count boundary components of a twisted ribbon. | Existing [cable](../scenes/cabledTrefoil/src/scene.js) and [ribbon](../scenes/ribbonKnot/src/scene.js). A Möbius ribbon is nonorientable and cannot be a Seifert surface. |

**Unresolved** — constructing a Seifert surface for an arbitrary input knot.
The current Milnor preset covers a specific polynomial family.

## 8. Differential geometry

| Subject | What to render | Support |
| --- | --- | --- |
| Gaussian curvature | Compare sphere, cylinder and hyperbolic paraboloid. On a ring torus isolate the two parabolic circles separating positive and negative curvature. | Library [curvature fields](varieties.md) on implicit equations. Existing [torus example](../scenes/curvature/src/scene.js). |
| Mean and Gaussian curvature | Apply both fields to the same surface. Compare the catenoid with the approximate Schwarz P field to test where H vanishes. | Existing [curvature study](../scenes/shared/studies/curvatureStudy.js) and [periodic example](../scenes/curvatureLattice/src/scene.js). |
| Gauss map | Select a spherical cap of normal directions. Show its full inverse image on the torus beside the cap on S². | Library [curvature.normal](../js/presets/patterns.js). Use unit gradients in a common frame and exclude singular points. |
| Principal curvatures and umbilics | On a triaxial ellipsoid, locate the four umbilics using the difference of the principal curvatures. | New implicit ellipsoid with three distinct semiaxes and a material mask on the curvature difference. |
| Lines of curvature | Use both explicit circle families on a Dupin cyclide. Compare with the local principal directions on another regular implicit surface. | Existing [cyclide](../scenes/cyclide/src/scene.js) and [principal directions](../scenes/principalGallery/src/scene.js). General integration of principal lines is unresolved. |
| Doubly ruled surfaces | Build both families of lines on a one-sheeted hyperboloid or hyperbolic paraboloid. | New finite union of [capsule SDFs](../glsl/library/shapes/sdf/primitives/capsule.glsl). Join equal coaxial rings with angular offsets ±α, 0 < α < π. For z = xy fix x or y in turn. |

## Suggested first renders

| Mathematical subject | Geometry to check first | Material, light and camera |
| --- | --- | --- |
| Scherk's first minimal surface | Several periods in a finite box. Keep the vertical lines continuous. | Pale plaster, high side light, camera inside the surface looking diagonally across the openings. |
| Trefoil Seifert surface | The handle and the entire boundary of one page. | Silver binding, two-sided satin finish, oblique view through the handle. |
| Integral Apollonian packing | Raise only disks of prime curvature. | Nickel and walnut with low side light to show the height differences. |
| Gauss map of a torus | Two inverse images of a small cap away from the poles. | Matching enamel on the torus and sphere. Align the view so both patches are visible. |
| {4,4,5} hyperbolic honeycomb | Follow the repeated joints toward the half-space boundary. | Close bronze joint in the foreground framing the smaller cells. |
| Kleinian sphere orbit | Compare two values of μ with fixed fold settings. | Matte white material and grazing light to separate tangent spheres. |
| Riemann surface of log((z−a)/(z+a)) | Check opposite winding and the phase inequality. | Two-sided sheet, low oblique view across both axes. |
| Klein bottle | Follow the neck through the wall. | Start opaque, then try smoked glass with a long rectangular reflection. |

Check the gallery thumbnail and a large render before selecting a scene.
The mathematical subject should be identifiable from its title. The image
should stand on its own without an explanation of the controls.
