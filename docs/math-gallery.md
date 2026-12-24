# Math gallery

[Proposed subjects and rendering methods](math-photography.md) · [Gallery plan](history/gallery-plan.md) · [House style](gallery-style.md) · [Live selection](../scripts/gallery.mjs)

Make each picture work as a photograph and give the reader one mathematical
experiment. A material can mark an exact locus, distinguish components or
reveal a cut. Keep controls close to the mathematics. Check the default
camera, both ends of each control and the small gallery preview.

The same surface can appear in several photographs. The two Steiner portraits
show how the setting changes the image, from a glass sphere on a stand to a
pink sheet whose singular lines run out of the frame.

## Algebraic surfaces

### Classical portraits

Twelve portraits run from the Clebsch cubic to the Sarti dodecic.

Clebsch, Cayley and Togliatti stand on slate, walnut and marble respectively.
Goursat sits on a window-lit table. Steiner is enclosed in
glass on a gold ring. The remaining surfaces float, with the camera inside the Barth
sextic and Sarti dodecic. Keep this mix when adding new portraits.

| Degree | Portrait | What to try |
| --- | --- | --- |
| 3 | [Clebsch](../scenes/clebschLines/src/scene.js) | Fade the 27 gold inlays by reducing their width. |
| 3, 4 | [Clebsch and its Hessian](../scenes/clebschPortrait/src/scene.js) | Follow the blue glass cones through the ivory cubic. |
| 3 | [Cayley](../scenes/cayleyNodes/src/scene.js) | Shrink the gold markers on lapis at the vertices of a tetrahedron. |
| 4 | [Steiner](../scenes/romanJade/src/scene.js) | Follow three gold lines through the triple point to the glass. |
| 4 | [Kummer](../scenes/kummerNodes/src/scene.js) | Find the 16 pearl markers from both sides. |
| 4 | [Goursat](../scenes/porcelainQuartic/src/scene.js) | Pierce six openings in glazed porcelain. |
| 5 | [Togliatti](../scenes/togliattiWood/src/scene.js) | Trace the 31 nodes of the solid walnut Dervish with grained pewter markers. |
| 6 | [Barth](../scenes/barthCloseup/src/scene.js) | Study five of the 50 finite nodes up close in lapis and walnut. |
| 7 | [Labs](../scenes/labsSeptic/src/scene.js) | Turn the celadon through one seventh of a revolution. Vary the scale inside the spherical cut. |
| 8 | [Endrass](../scenes/octicCrystal/src/scene.js) | Vary the saturation of the [archived glaze](../scenes/endrassOctic/src/scene.js) around the opening. |
| 10 | [Barth](../scenes/barthDecic/src/scene.js) | Follow a gilded spherical section along a fivefold axis. |
| 12 | [Sarti](../scenes/sartiDodecic/src/scene.js) | Look outward from inside the surface and vary its outer radius. |

Possible further studies include translucent jade for Steiner, a gem enclosing
Kummer, frosted glass for Endrass, and a degree-nine
Escudero portrait. Keep the mathematics legible through the material.

### Discriminants in enamel

A moving gold section ties these four prints together. The cuspidal edge
and swallowtail open the sequence. The elliptic and hyperbolic umbilics
form a pair. All four use the [same studio and section controls](../scenes/shared/studies/discriminantStudy.js).

### The A, D and E families

Three triptychs set the jade, vermilion and cobalt surfaces inside crystal spheres.

### Singularities in pink

The Whitney umbrella, double pinch and Roman surface follow a line of
crossings through one, two and six pinch points. The cubic discriminant
has a curved cusp. Ding Dong and the five fibers close the sequence
with a node on a surface and a node on a curve.

### Archived studies of cubics

- [Blowing up six points](../scenes/sixPoints/src/scene.js) pairs the archived
  plane diagram with its own cubic. Switch the six exceptional lines, fifteen
  lines through pairs and six conics through five points on and off in both views.
- [A double six](../scenes/doubleSix/src/scene.js) isolates two sets of six
  skew lines on the Clebsch cubic. Silver beads mark the 30 crossings.
  Select a gold line to keep just its five beads and turn the line it misses
  red. Reveal the cubic or enclose the sculpture in a glass sphere.
- [A tritangent plane](../scenes/tritangent/src/scene.js) shows a single glass
  disk intersecting the emerald Clebsch cubic along three gold lines.
  Silver beads mark the three points of tangency.
- [An Eckardt point](../scenes/eckardt/src/scene.js) uses the diagonal form
  of the Clebsch cubic. All three lines in the glass tangent plane meet
  at one silver bead. The cubic itself is smooth there.
- [Clebsch and its Hessian](../scenes/clebschHessian/src/scene.js) places both
  surfaces in the same coordinates. The cubic stays amber and the quartic stays
  sapphire blue as they trade porcelain and tinted glass finishes.

A further study could compare the topological types of real cubic surfaces.

### Archived study of quartics

[A circle of contact](../scenes/kummerTrope/src/scene.js) shows one plane of
the Kummer 16₆ configuration. Its doubled conic is a circle through six nodes.
Four of the sixteen conics are circular in this affine view.

Further studies

- Deform the Kummer family. Choose a smooth real quartic for a K3 portrait.
- Engrave the 28 bitangents of a suitable real plane quartic.
- Make a pencil of quartics with two sculptural endpoints.

### Constructions

- Carve an inequality from veined marble. Keep veins continuous over the cut.
- Suspend a two-sided surface inside glass.
- Separate the positive and negative regions in maple and walnut. Choose
  a direction of separation that avoids collisions or use an exploded view.
- Stack thin brass sections and pull the stack apart.
- Nest translucent level sets and cut a window through the layers.
- Trace moving plane sections in gold. Compare tangent sections at elliptic,
  hyperbolic and parabolic points. Mark the parabolic locus using curvature.
- Trace the intersection of two translucent surfaces with a gold tube.
  Test opCurveTube near tangencies.

### Projective geometry

Compare an affine chart with the stereographic double cover. Show antipodal
partners, move the hyperplane at infinity, mark the curve at infinity and
assemble several affine portraits of the same projective surface. Animate
a projective transformation with a slider.

### Families and fibrations

- Elliptic curves and their discriminant, a fibration with a moving gold fiber,
  then nodal and cuspidal special fibers.
- Markoff levels, Goldman boundary traces and Vieta orbits.
- A pencil of cubics and a degeneration into simpler surfaces.
- A comparison of quadrics and a moving level through a cone.

## Curvature

The seven photographs in [Curvature](../scripts/gallery.mjs) begin with a
straight section of a saddle and end with the folds of a parallel surface.

| Photograph | Experiment |
| --- | --- |
| [Normal sections](../scenes/normalSections/src/scene.js) | Turn the disk from 0° to 90°. At 45° the section is straight. |
| [Asymptotic lines](../scenes/asymptoticLines/src/scene.js) | Hide each family of straight rulings in turn. |
| [Gaussian curvature](../scenes/curvatureGlaze/src/scene.js) | Follow a contour of constant Gaussian curvature as the two handles swell. |
| [The Gauss map](../scenes/gaussMap/src/scene.js) | Tilt the grid on the sphere and find both copies of its north pole on the torus. |
| [Dupin cyclide](../scenes/cyclide/src/scene.js) | Follow the two families of principal circles. |
| [An umbilic](../scenes/umbilicDetail/src/scene.js) | Reveal the second family of principal curves near the point where the two principal curvatures agree. |
| [Parallel surfaces](../scenes/parallelSurfaces/src/scene.js) | Follow the gilded edges of four nested hourglass shells. Increase Normal offset from 0.9 to 2.75 and watch the outer sheet fold back on itself. |

Keep [the torus geodesic](../scenes/torusGeodesic/src/scene.js) provisionally.

The hourglass comes from revolving a parabola about an axis parallel to its
directrix. The four shells are equally spaced along the original normals.
At offset 1 the red sheet first becomes singular at the waist. Above 1 two
cusps separate in each cut edge and the sheet crosses itself. At 2 the
ivory sheet reaches the same transition.

Set [focal surfaces](../scenes/focalSurfaces/src/scene.js) aside. The photograph
leaves the connection between the two sheets and the original ellipsoid unclear.

## Other Math groups

| Group | Experiments to develop |
| --- | --- |
| Minimal surfaces | Catenoid and helicoid, Scherk, cutaways of periodic Fourier approximations. |
| Knots, links and fibrations | [Three glass portraits](milnor-pages.md), [two ceramic Hopf fiber studies](milnor-pages.md#hopf-fiber-studies) and the trefoil open book are in Math. Further subjects include cables, ribbons and Hopf fibers paired with base points. |
| Hyperbolic plane | [Disk and band tilings](hyperbolic-gallery.md), dual tilings, a wire weave, Indigo Cuff, a glazed upper half-plane wall, Farey arches, a porcelain hyperboloid, Lagoon Glass, a bronze screen, a [stereographic lantern](gallery/tilingLantern.jpg) and [Poincaré and Klein disks](gallery/modelShadows.jpg). |
| Hyperbolic 3-space | An ideal octahedron, [an icosahedron in gold and amber](gallery/amberIcosahedron.jpg), a right-angled dodecahedron, a porcelain helicoid, loxodromic orbits in glass, a horospherical lattice, [Honeycomb Ball](gallery/honeycombBall.jpg), honeycomb interiors, [Dodecahedral Section](gallery/dodecahedralSection.jpg), vaults and rose windows. |
| Limit sets | Intersecting and tangent mirrors, then Kleinian groups. Cyclic spirals, a rank-two Schottky group and [Kleinian Dawn](gallery/kleinianDawn.jpg). Tetrahedral, octahedral and icosahedral inversions, the 24-cell, an 18-bead trefoil necklace and a detail of the 243-mirror trefoil. The section closes with [a wild trefoil](gallery/trefoilPearlDetail.jpg) at generation 4. See [generators and constructions](schottky-inversions.md). |
| Circle and sphere packings | Ford spheres, Gaussian Ford horoballs, [the Pappus chain](gallery/pappusLace.jpg), the [Apollonian puzzle](gallery/apollonianPuzzle.jpg), [enamel](gallery/apollonianEnamel.jpg) and [shell](gallery/apollonianShell.jpg), Soddy spheres, [a Soddy packing in slate](gallery/soddyLimit.jpg) and [a porcelain lantern](gallery/packingLantern.jpg). |
| Riemann surfaces | [The logarithm of a ratio](gallery/logarithm.jpg) and [one turn at its zero](gallery/logarithmDetail.jpg) share a gold coordinate grid. The other four views show the [square root](gallery/squareRoot.jpg), [cube root](gallery/cubeRoot.jpg), and elliptic curves with [two sheets](gallery/ellipticRoot.jpg) and [three sheets](gallery/threefoldWide.jpg). |
| Black holes | [Afternoon light](gallery/blackholeWindow.jpg) and [Eclipse](gallery/blackholeEclipse.jpg) use the same [curved light model](curved-light-blackhole.md). Compare the pool of light in [A single lamp](gallery/blackholeRoom.jpg) with the overlapping caustics in [Red and green](gallery/blackholeSpectrum.jpg). In [Negroni for Two](gallery/blackholeBar.jpg), two overlapping lens fields bend the rims of the glasses. In [Event Horizon](gallery/graphInfall.jpg), the camera sits just above a [flat wire lattice](../scenes/graphInfall/src/scene.js). Light from the far side curves around the black hole and passes through gaps in the foreground. The wires run to the center. Their warm glow peaks at radius 0.92 and fades inward with `smoothstep`. The [Singularity paperweight](gallery/blackholeCrystal.jpg) and [Captured accretion disk](gallery/blackholeEmbers.jpg) confine the field to a glass sphere. [Three paperweights](gallery/blackholeTrio.jpg) compares ordinary glass with [two equal-mass black holes](curved-light-blackhole.md#three-paperweights). Set Mass to zero to give all three spheres the same optical properties. |

Showcase ideas include a dyed wood packing puzzle, brass projection instrument,
enamel cuff, glass 120-cell paperweight and a wooden singularity with removable sections.
