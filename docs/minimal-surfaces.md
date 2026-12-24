# Minimal surfaces

[Math gallery](math-gallery.md) · [Eight proposed collections](math-photography.md) · [Equation support](varieties.md)

## Math gallery selection

Run `npm run dev catenoidAndHelicoid` or substitute a scene name below.
The first five photographs appear under Minimal surfaces and the last five under Triply periodic minimal surfaces.

| Subject | Scene | Current composition |
| --- | --- | --- |
| Catenoid and helicoid | [catenoidAndHelicoid](../scenes/catenoidAndHelicoid/src/scene.js) | Equal heights, teal and ivory enamel, copper edges. Vary the rise per radian and rotation of the helicoid. |
| Both Scherk surfaces | [scherkPair](../scenes/scherkPair/src/scene.js) | A common period length in two fixed balls. Turn off Trim ends to see the full spherical cuts. |
| Scherk's second surface | [scherkSecond](../scenes/scherkSecond/src/scene.js) | Two openings in a translucent porcelain shell with a gold border. |
| Costa surface | [costa](../scenes/costa/src/scene.js) | Blue-green porcelain with the conformal grid in gold. Vary the middle disk radius, outer ends radius and grid density. |
| Enneper surface | [enneper](../scenes/enneper/src/scene.js) | Red and ivory sheet with a curvature-line grid and a variable spherical cut. |
| Schwarz P | [schwarzP](../scenes/schwarzP/src/scene.js) | A low view through a junction of concrete passages. Warm and cool lights in adjacent cells reflect in the polished floor. |
| Schwarz P cutaway | [schwarzPCutaway](../scenes/schwarzPCutaway/src/scene.js) | Move a diagonal plane through a marble block three periods wide. |
| Schwarz D | [schwarzD](../scenes/schwarzD/src/scene.js) | One region cut from a walnut cube two periods wide. |
| Gyroid | [gyroidLabyrinths](../scenes/gyroidLabyrinths/src/scene.js) | Celadon and red copper networks. The cut removes only copper. |
| Fischer–Koch S | [fischerKochS](../scenes/fischerKochS/src/scene.js) | A shallow rectangular cut in ivory porcelain. |

The last five scenes use Fourier approximations. The remaining ideas below are
alternatives for refinement.

The archived [catenoid and helicoid](../scenes/catenoidHelicoidStudy/src/scene.js),
[Scherk surfaces](../scenes/scherk/src/scene.js), [three periodic fields](../scenes/periodicSurfaces/src/scene.js)
and [four more](../scenes/periodicLace/src/scene.js) share a
[comparison layout](../scenes/shared/minimalSurfaces/minimalStudy.js). It cuts every surface with
a ball and emphasizes the circular cut in gold. For individual scenes,
choose the boundary to suit the surface. Leave the comparison scenes intact.

## 1. Catenoid and helicoid

These two members of the same associate family already have independent
[implicit equations](../glsl/library/shapes/varieties/minimal.glsl).
Use level zero throughout. Here a > 0 sets the length scale and r² = x² + y².

| Subject | Geometry | Proposed photograph |
| --- | --- | --- |
| Catenoid | r² = a² cosh²(z/a). Cut at z = ±b to obtain two equal boundary circles of radius a cosh(b/a). | A polished steel sheet between two narrow circular rims. Aim just above the waist so the far rim is visible through the opening. Use a tall rectangular light to trace the change of curvature. |
| Helicoid | x sin(z/a) − y cos(z/a) = 0. Clip by r ≤ R and two horizontal planes. A full turn rises 2πa. Keep both halves of every ruling through the axis. | A broad sheet with dark copper on one side and pale enamel on the other. Look down the axis at a slight angle so successive turns overlap. Adjust the pitch relative to the fixed cylinder radius. |

A second catenoid construction is worth testing. Fix the boundary circles
at radius R and half-separation b. Solve R = a cosh(b/a) for a on either
side of the minimum of the right-hand side. For instance R = 1, b = 0.5
gives waist radii a ≈ 0.235095 and a ≈ 0.848338. These are two minimal annuli with the
same boundary, using the existing surface twice. Check whether both necks
read clearly in a matched pair of views.

The continuous associate family still needs a robust implicit method.
Interpolating the two scalar fields does not preserve minimality.

## 2. Scherk surfaces

### How much of each surface is visible?

In [the pair](../scenes/scherkPair/src/scene.js) each ball has diameter 2.5.
Period length L scales both equations by L/(2π). The ball spans 2.5/L
coordinate periods along each periodic axis. At the default L = 1.08
this is about 2.31 periods. With Trim ends enabled a slab also bounds
the height of the first surface and a cylinder bounds the transverse
radius of the second. Neither cut is a fundamental domain.

For Scherk I the translations (2π,0) and (0,2π) in the unscaled horizontal
plane preserve the defining function. Shifting by (π,π) or (π,−π)
negates it, preserving the zero set but swapping its two sides. The
diagonal vectors span a primitive translation cell of the uncolored set.
The two-sided finish repeats on the larger axis-aligned square.
For Scherk II the axial period is 2π. The unbounded ends of both
surfaces extend beyond any fixed ball.

Seeing additional handles in a larger cut is distinct from adding genus
to the quotient. For the latter see [Weber and Wolf on doubly periodic
Scherk surfaces](https://arxiv.org/abs/1007.5478) and [Hoffman, Karcher
and Wei on the singly periodic genus-one helicoid](https://arxiv.org/abs/math/9605222).
Neither construction has an implicit implementation here.

### Scherk's first surface, doubly periodic

Use exp(z) cos y = cos x. Start with a single graph over
−π/2 < x,y < π/2, then use the full equation across several periods.
The vertical lines at cos x = cos y = 0 belong to the extension.

### Scherk's second surface, singly periodic

Use sin z = sinh x sinh y. The period is 2π along z. The four ends approach
the planes x = 0 and y = 0. At z = kπ the section consists of two crossing
lines, and between these heights the branches reconnect in alternating pairs.

The [individual scene](../scenes/scherkSecond/src/scene.js) uses the same
surface after a rotation and a quarter-period shift. In equation coordinates

    cosh(√2 z) = cosh(√2 x) + 2 cos y.

Looking along z, a through opening occurs where the right side is below 1.
The two visible openings are centered at y = ±π. The oval cut limits y
to ±1.94/0.32, just short of ±2π. Thicken the surface before intersecting
with the ellipsoid. Its normalized radius defines the border on both faces.

### Varying the angle between the asymptotic planes

This is a new equation using operations already supported by the
[equation parser](../js/scenegen/equations.js). Let c = cos α and s = sin α.

    F = c² cosh(x/c) − s² cosh(y/s) − cos z = 0

The asymptotic planes have slopes ±tan α in a horizontal section.
Try α from 25° to 45°. At 45°, put u = (x+y)/√2 and v = (x−y)/√2.
The difference of coshes reduces to sinh u sinh v = cos z, recovering
the archived surface after an orthogonal change of coordinates and a
vertical translation. Treat the right-angle case as the reference render.

For a check, set C = cosh(x/c), D = cosh(y/s), t = cos z.
The Hessian is diagonal with entries C, −D, t. Write p, q, r for the
squares of the x, y, z derivatives. The numerator of twice the mean
curvature, up to the normal convention, is

    C(q+r) − D(p+r) + t(p+q).

Substituting p = c²(C²−1), q = s²(D²−1), r = 1−t² and
t = c²C−s²D gives zero. Keep the domain finite and check the step size
near the ends where both coshes become large. This formula has been
checked numerically in double precision. It has no GPU render yet.

## 3. Enneper surface

The [portrait](../scenes/enneper/src/scene.js) and the [glass marble](../scenes/enneperMarble/src/scene.js)
use [`lib.enneper({size: 1})`](../glsl/library/shapes/sdf/topology/enneper.glsl)
with different scales and spherical clips. The unit surface has parameters

    x = u(1 − u²/3 + v²)
    y = v(1 − v²/3 + u²)
    z = u² − v².

Why keep a second representation? At z = 0 the [degree-nine equation](../glsl/library/shapes/varieties/minimal.glsl)
in `varieties.enneper()` becomes −((y²−x²)/2)³. Its full gradient
vanishes along both diagonals, even at the smooth saddle. The resulting
distance estimate drew diagonal seams and could register hits above the sheet.

Keep t = u² + v². Adding the squares of x and y gives
t(1+t/3)² = x²+y²+4z²/3. The left side increases on t ≥ 0, so there is
a unique nonnegative solution. Subtracting the squares then gives
x²−y² = z((1+t/3)(1−t)+4z²/9). This field has a unit gradient at the
origin. The shader differentiates the cubic implicitly to evaluate the gradient.

The grid uses |u| = √((t+z)/2) and |v| = √((t−z)/2). The lines are
symmetric about each axis, so the signs are unnecessary even at a double
curve. The first fundamental form is (1+t)²(du²+dv²) and the second is
2(du²−dv²) up to orientation. Thus the grid is conformal and its lines
follow the principal directions. **Grid spacing** is measured in the
parameter plane. **Line width** gives the half-width as a fraction of a cell.

The portrait’s radius control fits larger regions into the same ball. In the surface's
own coordinates, the double curves begin at (0,0,±3). At |z| ≥ 3 they
satisfy x²+y² = 8z²(|z|−3)/9, with x = 0 for positive z and y = 0 for
negative z. The flag `reverseData` switches at 2|z| = 3+t. Swap the two finishes
there to compensate for the reversal of the implicit normal along each sheet.
Start at radius 1.94 and try 3.7 to include the intersections.

## 4. Triply periodic minimal surfaces · Fourier approximations

All seven [periodic fields](../glsl/library/shapes/varieties/periodic.glsl)
repeat under a 2π translation along each coordinate axis. These short
Fourier sums approximate the named surfaces. Their zero sets generally
have nonzero mean curvature. Label the approximation on each gallery card.

| Subject | Field | Proposed view |
| --- | --- | --- |
| Schwarz P | schwarzP | Look through a succession of axial openings. Try a rough pale stone interior with light entering through the transverse channels. |
| Schwarz D | schwarzD | Fill one sign of the field and cut through a junction. Choose a view showing the four branches of the diamond network. |
| Gyroid | gyroid | Show how the two labyrinths interlock. Use a cutaway of one region and a contrasting finish on the other, leaving a gap between them. |
| Neovius | neovius | Center a large opening and check whether the smaller surrounding necks stay legible. |
| Schoen I-WP | iwp | Compare the two signs separately with the same cut. Select the one with the clearer network of junctions. |
| Fischer–Koch S | fischerKochS | Look obliquely through adjacent cells to show how the passages turn. |
| Lidinoid | lidinoid | Start with a single cell and inspect the small openings before extending the cut across neighboring cells. |

For the first comparison use the same box spanning two periods per axis,
the same scale and neutral light. Check three constructions separately.

- **Interface** — F = 0 as a two-sided sheet.
- **Labyrinth** — intersect F < 0 or F > 0 with the box. The cut faces show the network in section.
- **Thick wall** — shell the interface before intersecting with the box. The archived [gyroid sphere](../scenes/gyroidSphere/src/scene.js) uses this order to keep the passages open.

Using F < −δ and F > δ separates the two regions. The gap has variable
physical width and the level shift can change connectivity. Inspect the
necks again after changing δ. Keep level zero as the reference.

## Costa surface

[Portrait](../scenes/costa/src/scene.js) · [Handle detail](../scenes/costaDetail/src/scene.js) · [Shader](../glsl/library/shapes/sdf/topology/costa.glsl)

```js
lib.costa({radius: 2.42, thickness: 0.022})
```

The y-axis is vertical. A cylinder of radius `radius` cuts the planar end
and both catenoidal ends. The distance estimate thickens the minimal
mid-surface by `thickness` on each side. Use radii from 1.6 to 3.1 and
positive half-thicknesses up to 0.05. Scale the object for other sizes.

The portrait trims this shell with two independent radii. **Middle disk radius**
controls the planar end and **Outer ends radius** controls both flared ends.
The cuts switch in the gap between the sheets, outside the handle.

The shader evaluates [Gray’s parametrization](https://mathworld.wolfram.com/CostaSurface.html)
with short theta series on the square torus. It folds points by symmetry,
looks up an initial parameter pair and projects onto successive tangent
planes. This is a numerical distance estimate. The closest point can
switch between sheets away from the surface.

Materials can use `chartData.xy` for the two periodic coordinates,
`chartData.z` for the distance to the mid-surface and `chartData.w` for
the local length per unit of parameter. The gold curves follow the
conformal coordinates. Setting Grid divisions to zero leaves the rim.

The [projection step](../glsl/library/math/surfaces.glsl) also works on
[Enneper’s star](../scenes/enneperStar/src/star.glsl). For a displacement
from the current point to the target, its two parameter corrections are
the dot products with the two tangents divided by their common squared
length. Each shader keeps its own starting point and parameter domain.

Run `node scripts/costa-seeds.mjs` to check the [seed table](../glsl/library/shapes/sdf/topology/costaSeeds.glsl) against the
CPU evaluator and test projection, conformality, symmetry and harmonicity.
Use `--write` to regenerate the table after changing the sample layout.

## Further work

The angle family and fixed-boundary catenoid pair are proposed additions.
Higher-genus examples and additional associate families remain
outside this plan until they have a tested implicit construction.
