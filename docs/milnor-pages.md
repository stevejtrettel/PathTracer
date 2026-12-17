# Milnor pages

[Photography plan](math-photography.md#7-seifert-surfaces-milnor-fibrations-knots-and-links) · [Portrait helper](../scenes/shared/milnor/milnorPortrait.js) · [Distance estimator](../glsl/library/shapes/sdf/topology/milnor.glsl)

Math → Knots, links and fibrations features [the trefoil](gallery/trefoilGlass.jpg),
[Solomon’s link](gallery/solomonGlass.jpg) and [the (3,4) close-up](gallery/milnorGlass.jpg).
Run `npm run dev trefoilGlass` or substitute another scene name.

## Earlier thin sheets in the Archive

| Scene | Exponents | Genus | What to follow |
| --- | --- | --- | --- |
| [hopfAnnulus](../scenes/hopfAnnulus/src/scene.js) | 2, 2 | 0 | Follow a grid line across the annulus from the ivory circle to the coral circle. |
| [trefoilPage](../scenes/trefoilPage/src/scene.js) | 2, 3 | 1 | Trace a single silver boundary through three crossings. |
| [solomonLink](../scenes/solomonLink/src/scene.js) | 2, 4 | 1 | Trace the cobalt and gold loops separately. Each goes twice around the other. |
| [cinquefoilPage](../scenes/cinquefoilPage/src/scene.js) | 2, 5 | 2 | Follow the gold line through all five lobes of the ruby sheet. |
| [genusThreePage](../scenes/genusThreePage/src/scene.js) | 3, 4 | 3 | Orbit from the side view to see where the ivory curve passes behind the folds. |

Each scene uses the closure of the page over the negative real ray for
F = zᵐ + wⁿ on the unit 3-sphere. The boundary F = 0 has gcd(m,n)
components. The page has Euler characteristic 1 − (m−1)(n−1).
Count handles using χ = 2 − 2g − b with b boundary components.
The openings visible from a particular camera can change as the sheet turns.

**Transmission** changes how much of the far side shows through the sheet.
**Binding |F|** adjusts the thickness of the solid tube |F| ≤ r around the
link. Its projected width varies. Neither control cuts the page.

The finite bounding balls enclose the whole page and tube. At projected
radius R, u = Re z = (R²−1)/(R²+1). For m = 2, Re F ≥ 2u²−1, which
exceeds the largest tube level 0.16 at R ≥ 3. For (3,4), use
Re F ≥ 4u³−3u−(1−u²)², which exceeds 0.16 for u ≥ 0.9. R ≥ 4.5 suffices.

## Glass study

Run `npm run dev milnorGlass` for a close view of the (3,4) page.
The camera focuses on the nearer strand at the crossing. The original
`genusThreePage` shows the whole surface.

The [casting](../scenes/milnorGlass/src/glass.glsl) thickens the negative
real ray in the complex plane before taking its inverse image under F.
The glass occupies points within the chosen half-width of that ray,
excluding the gold tube |F| ≤ 0.112. Both regions share a wall.
The thickness varies across the sculpture, and absorption depends on
the distance light travels inside it. Set **Glass index** to 1 to see
the tint without refraction, then return it to 1.47.

### Full glass portraits

Keep [milnorGlass](../scenes/milnorGlass/src/scene.js) as the selected
close-up. These two studies use the same construction with z² + wⁿ
and show the whole boundary. Run either with `npm run dev` and the scene name.

| Glass portrait | Thin sheet | What to compare |
| --- | --- | --- |
| [trefoilGlass](../scenes/trefoilGlass/src/scene.js) | [trefoilPage](../scenes/trefoilPage/src/scene.js) | Follow the pale gold strand through the three emerald lobes. |
| [solomonGlass](../scenes/solomonGlass/src/scene.js) | [solomonLink](../scenes/solomonLink/src/scene.js) | The silver and gold rings meet the same blue glass sheet. Follow one ring behind the other at each crossing. |

The [glass shape](../scenes/shared/milnor/linkGlass.glsl) takes the exponent n and
half-width in the F-plane. Both [portraits](../scenes/shared/milnor/linkGlass.js)
use a warm spot behind the sculpture and a cooler one below it. Compare
the window reflections as you change the glass index.

## Hopf fiber studies

The [full portrait](gallery/hopfPorcelain.jpg) and the close-up are in Math. Each pair of circles links once.
In [hopfPorcelain](../scenes/hopfPorcelain/src/scene.js), sixteen points
are equally spaced by arc length along a loxodrome on S². Between latitudes
−25° and 78°, longitude advances 2.24 turns at a constant rate with
respect to Mercator height asinh(tan φ). The curve crosses every meridian
at the same angle.

The [gallery close-up](gallery/hopfTangle.jpg) uses a different spiral.
In [hopfTangle](../scenes/hopfTangle/src/scene.js), fifteen points spiral
over a spherical cap at golden-angle increments. Lower **Radius in S³** to
follow individual strands. **Glaze crackle** changes the ceramic finish.

The [shared shape](../scenes/shared/hopf/ceramicFibers.js) finds the nearest base point
on S², then evaluates the tube around its fiber. If the smallest angle
between base points is α, the closest pair of fibers in S³ is α/2 apart.
The radius slider stops just below α/4 to keep the tubes disjoint.

## E₇

[Glass page](../scenes/e7Milnor/src/scene.js) · [Open book](../scenes/e7Book/src/scene.js) · [Polynomial](../scenes/shared/milnor/value.glsl)

The two components of F = z(z²+w³) = 0 are the silver circle z = 0
and the gold trefoil z²+w³ = 0. On the circle, the second factor is w³,
so its argument winds three times. The weighted circle action
(z,w) ↦ (exp(3it)z,exp(2it)w) advances the phase of F by 9t.
The Jacobian algebra has basis 1,w,w²,w³,w⁴,z,zw. Thus the Milnor
number is seven and the page with two boundary components has genus three.

The glass casting thickens the negative real ray in the F-plane.
In the book, Full page = 0 leaves all sheets short. Choose 1 for
that same negative-real page or step around the phase circle. The
selection wraps after Pages. The outer cut at radius 4.5 contains
the complete first page. A page over the positive real ray meets
the stereographic projection pole and extends outside the cut.

The [Math portrait](gallery/e7Book.jpg) shows eight short pages, amber near the trefoil and teal near the circle.

### Archived study with one glass leaf

[Scene](../scenes/e7GlassBook/src/scene.js) · [Distance](../scenes/shared/milnor/distance.glsl) · [Page selection](../scenes/e7GlassBook/src/book.glsl)

Glass page chooses one of the eight equally spaced rays, numbered
from the negative real ray. Only the other seven rays contribute to
the short paper sheets. The radius 4.5 cut closes the glass casting,
particularly for page 5, which passes through the projection pole.

The color coordinate is d(circle)/(d(circle)+d(trefoil)), using the
round distance in S³ before projection. The circle distance is asin |z|.
For the trefoil maximize the real inner product with
(ia exp(3it), b exp(2it)), where a² = b³ and a²+b² = 1. The shader
uses eleven bisections after aligning the phases. The short sheets
use the nearer component and vary the shade by page. The glass
interpolates the two transmission colors at the chosen Tint depth.
