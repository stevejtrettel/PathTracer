# Cubic inversion groups

Open [Coxeter angles](../scenes/coxeterAngles/src/scene.js) and change
**Mirror angle** between π/5, π/6 and π/7 to compare the openings.
**Section depth** runs from the exterior to the deepest cut. At π/4 the
exterior is a complete sphere, so the slider starts at a cut retaining
57.75% of the reference radius. The camera stays fixed and each cut is
enlarged to fill the frame. Thickness uses displayed coordinates.

## Geometry

Use the six faces of [-1,1]^3 and the sphere about zero with squared
radius m = sec²(π/n). The sphere and cube faces meet at angle π/n.
The open balls about cube corners have radius ρ = √(3−m). Their
boundaries are orthogonal to the sphere, so inversion preserves each of
these balls. For n = 4 the corner balls are tangent along cube edges.
For n > 4 they overlap. These balls are cavities, distinct from the
inversion mirrors in the construction scene.

The presentation map is q = L p / |p|² + (1,1,1), with L = 2.473ρ.
It exchanges one corner ball with the exterior of a ball of radius
2.473. Periodic wrapping is equivalent to reflecting into the cube up
to coordinate signs, which do not affect the symmetric cavity test.

## Measuring depth in a corner ball

The [Coxeter family](../scenes/coxeterAngles/src/gasket.glsl) and
[unit cubic packing](../scenes/cubicPacking/src/cubic.glsl) share
[`cubicCavityDepth`](../glsl/library/math/cubicInversion.glsl).
In the unit packing L = 1 and m = 2.

At each fold choose the nearest corner z. Invert q in the central
sphere when |q|² < m, then wrap again. The search ends on reaching
the outside of the mirror in the cube, near the pole, below the scale
threshold or at the chosen number of folds (48 in the Coxeter family). No orbital point cloud is generated.

Let s be inverse local magnification. Track the quadratic coefficients
(a,b,c) of s (|q|²,q,1) as functions of the initial point p.
Translation by −t sends a to a−2b·t+c|t|² and b to b−ct.
Inversion exchanges a and c with factors m and 1/m.

For a point inside the current corner ball, set
H = s (ρ² − |q−z|²)/ρ and k = (a−2b·z+mc)/ρ.
These are normalized power and signed curvature of the pulled-back
sphere. Its depth d satisfies H = 2d − kd², hence
d = H/(1 + √(1−kH)). This also handles the exterior orientation.
At order four the balls have disjoint interiors, so the first positive
depth suffices.

The Coxeter family takes the largest depth encountered, subtracts
the chosen thickness and marches at 75% of that estimate. Each sphere depth is exact in
real arithmetic. The field is a finite approximation. In particular,
overlapping balls can have a larger distance to the residual set than
the largest individual depth. Unresolved points are retained. For
close-ups check convergence at smaller thickness and march tolerance
as well as greater depth. A rigorous stopping test would bound all
unvisited cavities in world coordinates.
