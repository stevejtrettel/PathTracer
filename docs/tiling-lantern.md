# How the lantern gets its wires

[Scene](../scenes/tilingLantern/src/scene.js) · [Distance function](../scenes/shared/tilings/lanternNet.glsl) · [Hyperbolic gallery](hyperbolic-gallery.md)

![Three brass wires meet at each green bead. Their shadows form a disk of heptagons.](gallery/tilingLantern.jpg)

Pick a point in the air just above a brass wire. To draw a round tube, the
shader needs to know how far that point is from the wire's centerline.
To draw a bead, it needs the distance to the nearest vertex. How can it
find both without building a list of every edge and vertex on the lamp?

Imagine dropping a perpendicular from the point to the hemisphere. The
foot tells us **which** edge and vertex to use. The length of the
perpendicular tells us how far we have stepped away from the tiling.
A right triangle puts the two measurements together.

## Drop the perpendicular

Use the half-space below the equator, with height $h=-z>0$ and metric
$ds^2=(dx^2+dy^2+dh^2)/h^2$. The unit hemisphere is a hyperbolic plane.
A small step of fixed hyperbolic length takes less and less Euclidean
space as $h$ approaches zero. This is why the brass wires can fit between
the tiny tiles at the rim.

For a sample $p=(x,y,z)$, set $n=(|p|^2-1)/2$. Its lift to the hyperboloid is

$$
X=\frac{1}{h}(x,y,n,n+1).
$$

The first three coordinates have positive sign in the Minkowski inner
product and the last has negative sign. The hemisphere becomes the plane
where the third coordinate vanishes. That coordinate, $n/h$, is the
hyperbolic sine of the signed distance $u$ to the plane.

Drop the third coordinate. The remaining vector has squared Minkowski
length $-1-(n/h)^2$. Rescale it to squared length $-1$ to get the foot
of the perpendicular on the two-dimensional hyperboloid.

$$
s=\sqrt{h^2+n^2}=h\cosh u,
\qquad Q=\frac{(x,y,n+1)}{s}.
$$

In the shader, `depth`, `normal` and `scale` are $h$, $n$ and $s$.
The expression passed to `h2Fold` is exactly $Q$.

## Reduce the tiling to one triangle

Join a tile center $A$ to a vertex $B$ and the midpoint $C$ of an adjacent
edge. For a heptagon with three tiles meeting at each vertex, the angles
are $\pi/7$, $\pi/3$ and $\pi/2$. Reflecting this triangle across its
sides generates the tiling.

[The plane library](../glsl/library/math/hyperbolicPlane.glsl) reflects
$Q$ back into this triangle. Reflections preserve distances and carry the
tiling onto itself. After folding, the nearest half-edge is $BC$ and the
nearest vertex is $B$. The shader calls the folded point `v`.

For the edge, `t.a` is the unit Minkowski normal to the line through $BC$.
If the in-plane distance is $r$, the absolute value of `h2Dot(v, t.a)`
already gives $\sinh r$. For the bead, `h2PointDistance(v, t.B)` gives
$r$ itself, so the shader takes its hyperbolic sine.

## Put the two legs together

The perpendicular of length $|u|$ and the in-plane segment of length $r$
meet at a right angle. The ambient distance $d$ to the edge or vertex
satisfies $\cosh d=\cosh u\cosh r$. Squaring and subtracting one gives

$$
\sinh^2 d=\sinh^2 u+\cosh^2 u\,\sinh^2 r.
$$

Multiply by $h^2$ and take the square root.

$$
h\sinh d=\sqrt{n^2+(s\sinh r)^2}.
$$

That square root is an ordinary GLSL `length`. The two calls differ only
in how they measure the second leg.

```glsl
float wire = length(vec2(normal, scale*h2Dot(v, t.a)));
float bead = length(vec2(normal, scale*sinh(h2PointDistance(v, t.B))));
```

As a check, put the sample on the hemisphere. Then $n=0$ and $s=h$,
so the formula recovers the in-plane distance after dividing by $h$
and applying the inverse hyperbolic sine. Directly above an edge along
its plane's normal, $r=0$ and only $|n|$ remains.

## Give the wire a radius

A tube of hyperbolic radius $R$ has boundary $d=R$. Since $h>0$, the
expression $h(\sinh d-\sinh R)$ is negative inside and positive outside.
The **Wire radius** control stores $\sinh R$. The bead uses 2.3 times
that value.

```glsl
return vec2(wire, bead) - width*depth*vec2(1.0, 2.3);
```

The minimum of these two values gives the union. The scene also uses the
pair as `partData` to choose the finish. Wherever the second value wins,
the enamel bead covers the brass wire.

The zero sets specify the geometry. Away from them the field only
estimates a Euclidean march step. `lanternNetDistance` shortens the step
and skips the fold far from the shell. It cuts the pattern off at
$h=0.035$, inside the brass band.

## Why the shadow is a Poincaré disk

The renderer traces straight Euclidean rays. A ray from the north pole
$(0,0,1)$ through a point $(x,y,z)$ on the unit hemisphere reaches the
floor at $z=-2.05$ with horizontal coordinates

$$
3.05\frac{(x,y)}{1-z}.
$$

This is stereographic projection scaled by 3.05. It describes the
centerlines for an ideal point source. The actual tubes have thickness
and the small spherical source softens their shadows.

Run `npm run dev tilingLantern`. Increase **Wire radius** and watch the
shadows widen. Then lower **Light height** from 1. The wires stay fixed
while the outer tiles stretch across the floor.

## Two shadows of the same tiling

![Matching hemispheres at different heights project amber and blue tilings onto one stone table.](gallery/modelShadows.jpg)

Run `npm run dev modelShadows`. Both [wire hemispheres](../scenes/modelShadows/src/scene.js)
have radius $R=0.55$. The two height controls measure the distance from
the tabletop to each equator. Raise each lamp in turn and watch the
outer edge of its shadow.

### Amber light and the Poincaré disk

The dome carries its bulb at the north pole. At equator height $h$, the
bulb is $h+R$ above the table. A ray through the equator travels one unit
out for each unit down. The disk therefore has radius $h+R$. Raising the
whole lamp by one unit adds two units to the diameter.

The default equator height is 0.64. Even if the south pole touched the
table, the disk would still have radius $2R$. In units of the projected
radius, the map from the lower unit hemisphere is $(x,y,z)\mapsto (x,y)/(1-z)$. This stereographic projection preserves angles.

### Blue light and the Klein disk

The open shade moves beneath a fixed, distant source. A screen above
the frame admits a narrow beam. With perfectly vertical rays the disk
would have radius $R$ at every height.

Orthogonal projection of the lower unit hemisphere gives the Klein disk.
One way to see this is to write its hyperboloid coordinates as
$(x,y,1)/(-z)$. The Klein map divides the first two coordinates by the
last, giving $(x,y)$. A geodesic on the hyperboloid satisfies a linear
equation through the origin. Substituting the hemisphere coordinates
gives $ax+by+c=0$, a vertical plane. Its orthogonal projection is a
straight chord.

The actual blue source is a small sphere at height $H=500$. For an
equator at height $h$, a central ray through the equator reaches the
table at radius $R/(1-h/H)$. This changes by about 0.2% per unit of
height. In units of this projected radius the central rays give

$$
\frac{(x,y)}{1-Rz/(H-h)}.
$$

Since $|z|\sqrt{1-z^2}\leq 1/2$ and $z\leq 0$, the displacement from
the ideal Klein position is at most $R/(2(H-h))$ in disk radii. That is
less than 0.06% of the radius throughout the slider range. Wire thickness
and the finite sources also affect the edges of the shadows.
