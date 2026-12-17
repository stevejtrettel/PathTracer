# Writing a scene

How to write a scene. The model behind it (what an object is, how a hit is
classified) is in [scene-system.md](scene-system.md). How the generator turns
a scene file into GLSL, and why it is built the way it is, is in
[generator.md](generator.md).

For a first JavaScript scene, copy an existing example and edit its
`src/scene.js`. Build the subjects as signed distance fields (SDFs) in
`objects`. Pick a ready-made setting such as `environment: studio()` and
the preset supplies the backdrop and lamps. [Section 12](#12--presets)
covers the lighting choices. Section 1 gives a complete example. See also the [gallery house style](gallery-style.md).

```sh
cp -R scenes/glassball scenes/myScene
npm run dev myScene
```

## Writing GLSL by hand

Copy the [ring and floor](../scenes/handwritten/src/scene.glsl) together with
[its settings](../scenes/handwritten/src/settings.js).

```sh
cp -R scenes/handwritten scenes/myScene
npm run dev myScene
```

The ring has a signed distance field. The floor is a traced environment.
Its `trace_Environment` shortens the ray's stopping distance and returns
the floor ID when the floor wins. Otherwise it returns `ID_NONE`.
At a floor hit, `environmentSurface` supplies the surface and normal.
The floor ID sits outside the SDF array.

To add another SDF object, give it the next integer ID and increase
`N_OBJ`. The floor ID moves with `N_OBJ`.

1. Add the object's distance to `sdfAll`, which fills `gSDF`.
2. Add its ID to `sdfOf` and `materialOf`. The tracer uses these to look up
   one object's distance and material. Update `isSheet` for a two-sided
   sheet with no interior.
3. Define `SCENE_MARCH` before `sdf_Scene`. Return the minimum unsigned
   distance to all subject boundaries, including plain spheres.
4. For backdrops and lamps define `SCENE_ENVIRONMENT`, `trace_Environment`
   and `environmentSurface`. A traced hit shortens the march and has no
   entry in `gSDF`. For lamps controlled by **Show Lights to Camera**,
   also define `SCENE_LIGHT_TRACE` and put their intersection tests in
   `int trace_Lights(Ray ray, inout float stop)`. Use the same stopping
   rule as the floor. Keep their shading in `environmentSurface`.
   Lamps left in a handwritten `trace_Environment` stay visible.
5. To aim at sphere lights, define `SCENE_SPHERES` and supply
   `numSphereLights()` and `SphereLight lightSphere(int i)`. For panels,
   define `SCENE_QUADS` and supply `numQuadLights()` and
   `QuadLight lightQuad(int i)`. Each table counts its own lights starting
   at index zero. The tracer adds the counts. These tables describe where
   to aim. The geometry and material determine what the ray hits.

Omit a flag and its functions together. The [tracer defaults](../glsl/tracer/sceneDefaults.glsl)
return `maxDist` for an absent group and zero for an absent light count.
For example, a scene that only marches a torus can write

```glsl
#define SCENE_MARCH
float sdf_Scene(vec3 p){ return abs(sdf_ring(p)); }
```

In `settings.js`, the optional `scene` object holds `sky`, `march` and
`knobs`. Each knob supplies a uniform and a
panel control. Use its name directly in GLSL, as the ring uses `ringColor`.
**Save to Scene** rewrites the settings file, keeping the declarations and
putting the current control values in `values`. It leaves the GLSL alone.

For a more involved starting point, export an existing JavaScript scene.

```sh
npm run gen -- glassball --export myGlass
npm run dev myGlass
```

This writes a snapshot to a new folder. Keep just one source file per scene,
either `scene.glsl` or `scene.js`. Use `--out file.glsl` for the shader alone.
The exported GLSL includes its own switches. Older exports with a
`scene.defines` array in settings still load. When migrating an older
handwritten shader, put its switches in GLSL and remove that array.

Subsurface walks use `insideOf` (`SCENE_SUBSURFACE`),
media use `isMedium` and `indexFieldOf` (`SCENE_HAS_MEDIA`), and an ambient
medium uses `ambientMedium` (`SCENE_AMBIENT_MEDIUM`).

## Writing JavaScript scenes

Two rules run through the generator:

- **The generator knows no mathematics.** It writes calls into hand-written
  GLSL (`glsl/library/`, `glsl/tracer/`) and applies a few fixed formulas to
  what a scene declares. Anything that knows particular numbers (the gradient
  of a noise, the standard room) is a preset you import.
- **A name in your GLSL is one you can see.** GLSL written in a scene may use
  functions from the library, functions the scene itself defines, knobs
  declared in the same file, and JS values put in with `${...}`. The generator
  makes up no names for you to rely on.

---

## 1 · A scene folder

```
scenes/<name>/
  src/scene.js          the objects, lights, environment and controls
  src/settings.js       the saved view
```

Vite supplies the page and passes the prepared scene and settings to `createScene`.
Here is a complete `src/settings.js` for a camera looking down at a ball
on the table.

```js
import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 8, elevation: 15}),
    aspect: 3/2,
    uiParams: {fov: 35, focalLength: 8},
};
```

Only `distance` is required by `orbitView`. It starts on the +z side of
the target (the origin by default). Positive `azimuth` swings toward +x
and positive `elevation` lifts toward +y. Both angles default to zero
degrees. The target is also the pivot for mouse orbit. Focus distance
(`focalLength`) is independent, so you can focus in front of the target.

**Copy Pose** and **Save to Scene** keep the exact `position`, the row-major
`facing` matrix (including roll), and the current orbit `target`. You can
also write these directly in `camera`. Older `scene.target` values still
work when `camera.target` is absent. Without either, JS scenes use the
average of known top-level subject positions and handwritten GLSL uses
the origin.

Only `camera` is required in the settings file. Leave out
`aspect` to fill the window. **Save to Scene** also writes the scene's knob
values under `values`.

For an older scene, move `location` to `camera` in the default export and
keep `uiParams`, `values` and `aspect` alongside it. Put `sky` and `march`
in `scene.js`. Remove saved `defines` because the generator derives them
from the scene.

The smallest real scene:

```js
import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

export default scene({
    objects: [
        solid('ball', {
            at:       [-1.0, 1.1, -1.2],
            shape:    lib.ball({radius: 1.2}),
            material: glass({absorb: [0.03, 0.005, 0.02], ior: 1.5}),
        }),
    ],
    lights: sphereLight({at: [-7.0, 4.0, 2.0], radius: 1.5, power: 100}),
    environment: room({center: [-5.75, 6.5, -5.0], half: [14.25, 7.5, 15.0]}),
});
```

Development pages generate GLSL on load. Standalone builds include the
generated GLSL. These commands let you inspect the scene and its libraries.

```
npm run gen <scene>              print the scene's GLSL
npm run gen -- --catalogue       every shape and formula the library offers
npm run gen -- --materials       the fields a material can set
```

---

## Common authoring errors

| Symptom | What to check |
| --- | --- |
| A control is missing | Pass the knob object to a shape or material, or interpolate it as `${amount}` inside a GLSL template. A bare GLSL name cannot register a knob. |
| A material is missing | Use `material` for a single region. For a filled glass, use `materials` with one entry per region. Supply only one of these keys. |
| A name collides | A filled object named `cup` can generate `cup_glass` and `cup_liquid`. Keep these names free. IDs use uppercase letters, so `Cup` and `cup` also collide. |
| A nested object fails validation | List the inner solid first. Give `nestedIn` the enclosing solid's name. A two-sided sheet has no interior. |
| A shader fails to compile | Run `npm run gen myScene` to see the emitted GLSL. Check the names and types in your custom fragments. |

## 2 · Objects

A scene is a list of entries, **listed inner to outer**. The order decides
which object a point belongs to where two overlap, and which one owns a wall
two objects share (the earlier). There are two kinds:

A shape defines a region by a function f. A `solid` fills the region
where f ≤ 0. A `surface` draws the zero set f = 0, with a material for each
face and no interior (§11). For example, the boundary of a ball is a sphere,
and the boundary of a half-space is a plane.

```js
const {ball, halfSpace} = lib;
const B = ball({radius: 1});
const H = halfSpace({normal: [0, 1, 0]});
const halfBall = B.intersect(H);

// Four alternative uses of the same geometry
solid('block', {shape: halfBall, material: stone});
surface('boundary', {shape: halfBall, front: red, back: blue});
surface('hemisphere', {shape: B, clip: H, front: red, back: blue});
surface('disk', {shape: H, clip: B, front: red, back: blue});
```

Both kinds of object accept a sharp `clip:` in local coordinates. A solid
gains a cut face, so `solid('block', {shape: B, clip: H, material: stone})`
also makes the half-ball. A surface ends at the cut. To blend an edge or
continue building the shape after the cut, use `.intersect()` (§3).

A surface can also take `keep:` with a boolean GLSL expression of the
local point `q` and [shape data](shape-data.md). For example,
`keep: curvature.negative` keeps just the saddle patches of a variety.
See [curvature and the Gauss map](varieties.md#curvature-and-the-gauss-map)
for colors, isolines and other predicates. You can combine `clip:` and
`keep:`. Both must pass.

A predicate gives no distance to its boundary. The marcher checks it
close to the sheet and steps past rejected samples by twice the hit
tolerance. Thin features can disappear at that scale, especially near
grazing rays. Lower the march epsilon for finer detail. Use `clip:`
for spatial cuts with a known distance function.

Give each distinct subject in a group a unique name, ignoring case. Use a letter followed by
letters, digits or underscores. The generator prefixes object identifiers and
control uniforms, so names like `flat` and `scatter` work. Conflicting lamp
and backdrop IDs are renamed internally. Keep subject names stable for
`nestedIn`. Field functions still use their actual GLSL names.

### Measuring primitives

Use outside dimensions from the center. A cylinder resting on the table
at y = 0 has its center at `halfHeight`, even when you round the rim.

```js
lib.cylinder({radius: 1, halfHeight: 0.4, rounding: 0.05})
```

Boxes and frames take `halfSize`. The frame's square struts are
`2 * halfThickness` across. Both cones take `halfHeight`. A triangular
prism takes the radius from its center to a vertex and `halfDepth` along z.
The [shape library](shape-library.md#primitive-dimensions) gives the conversions
for older scenes.

### Placing objects

Read transformations from left to right. Each method returns a new placement.
Shapes, solids, surfaces and groups all understand `.translate([x, y, z])`,
`.rotate(axis, degrees)`, `.rotateX(degrees)`, `.rotateY(degrees)`,
`.rotateZ(degrees)` and `.scale(amount)`. A scale can be a positive number,
a positive float knob or three positive numbers. Angles and individual
translation components can also be knobs or GLSL expressions.

```js
const block = lib.box({halfSize: [1, 1, 0.55]});
const drill = lib.cylinder({radius, halfHeight: 1, rounding: 0}).rotateX(90);
const frame = solid('frame', {
    shape: block.subtract(drill).round(0.035),
    material: walnut({scale: 1.4}),
});

const placed = frame.rotateY(-23).translate([0, 1.035, 0]);
```

In [Drill a block](../scenes/drilledBlock/src/scene.js), turning the
cylinder changes the cut. Turning the finished solid carries its wood grain
along. A material explicitly written in world coordinates `p` stays fixed.

Rotations and scales act about the origin. Translate last to put a turned
object in place. Translate first to swing it around the origin. The short
form `at: [x, y, z]` sets the initial position. Existing `scale:`, `rotate:`
and `at:` options apply in that order before any chained methods. A custom
`bound:` must enclose that initial shape including its initial rotation and
scale. Chained methods carry the bound along.

### Groups and copies

A group places several objects together. Build its parts around a useful
origin, such as the hinge of a lamp or the bottom of its base.

```js
import {scene, group, solid, lib} from '../../../js/scenegen/index.js';
import {metal, metals, walnut, studio} from '../../../js/presets/index.js';

const bead = group('bead', [
    solid('wood', {
        shape: lib.ball({radius: 0.6}),
        material: walnut(),
    }),
    solid('band', {
        shape: lib.torus({ringRadius: 0.61, tubeRadius: 0.04}),
        material: metal({specular: metals.gold}),
    }),
]);

export default scene({
    objects: [
        bead.rotateY(35).translate([-0.8, 0.65, 0]),
        bead.scale(0.8).rotateY(-45).translate([0.8, 0.52, 0]),
    ],
    environment: studio(),
});
```

A group can contain solids, two-sided surfaces and other groups. Leave
traced lamps and backdrops in `lights` and `environment`. A glowing solid
belongs in the group with the rest of the fixture.

- Reuse a solid, surface or group to make copies. Each copy gets its own
  object IDs and uses the original controls. Each copy adds its own SDF
  evaluations. For a regular lattice of a single shape, see `.repeat()`.
- Each part keeps its own material, clip and interior. Use `.union()`
  when you want a single shape with one boundary.
- Use local names in `nestedIn` and list inner solids first. Group an
  inclusion with its enclosing solid before copying the pair. An outer
  group can also supply the enclosing solid.
- In [the two lamps](../scenes/groupStudy/src/scene.js), the head pivots
  within the lamp. Head tilt moves both heads. Right lamp size changes
  only the second copy.

---

## 3 · Shapes

There are four ways to make a shape.

```js
profile.circle({radius: 0.2}).revolve(1)  // a turned profile
lib.ball({radius: 1.2})            // a GLSL file in glsl/library/shapes/sdf/
shapes(source).tumbler()           // a GLSL file kept beside the scene (§4)
variety('x^3 + y^3 + z^3 - 1')     // an equation (§10)
```

Both `lib` and `shapes(source)` are ordinary objects. Use `Object.keys(lib)`
to see the available names, or `const {ball, halfSpace} = lib` to use those
functions directly. The GLSL name determines the JavaScript name, so
`ballDistance` defines `ball` and `halfSpaceDistance` defines `halfSpace`.

Parameters are given by name. A misspelled one is refused, with the names the
shape does take. How a shape file is written: [shape-library.md](shape-library.md).

Every shape in `objects` contributes to the march. Use `lib.ball` for a
sphere you want to sculpt or fill with glass. For a round lamp, use
`sphereLight`. The lamp has an exact intersection and a direct normal.

### Reflection polyhedra and the Poincaré ball

Use `polyhedron('dodecahedron', {faces: false, edges: true, vertices: true})`
from the presets for an open cage. See [reflection polyhedra and the
Poincaré ball](reflections-and-poincare.md) for all 16 named figures,
custom mirror weights, and the hyperbolic primitives.

### Repeating a shape in a honeycomb

Import `honeycomb` from `js/scenegen/index.js`. Use
`honeycomb([5, 3, 4]).repeat(shape, {at: 'cell'})` to place a shape
in each dodecahedron. See [repetition in both views](reflections-and-poincare.md#repeating-shapes-in-hyperbolic-space)
for the atlas, cell walls, edge tubes and examples.

### Draw a profile in 2D

Import `profile` from `js/scenegen/index.js` alongside `scene` and `solid`.
Revolving, extruding, bending or twisting a profile gives an ordinary shape.
For example, the [profiles scene](../scenes/profiles/src/scene.js) makes
a frame by hollowing a hexagon before extruding it.

```js
const frame = profile.polygon({sides: 6, radius: 0.96})
    .shell(0.095)
    .extrude(0.16, {rounding: 0.028});
```

- `.revolve(radius = 0)` spins the profile around y. The point `[x, y]`
  sits at distance `radius + x` from the axis, at height `y`. Only the
  part at nonnegative radial distance is used.
- `.extrude(halfDepth, {rounding: 0})` extends the xy profile from
  −halfDepth to +halfDepth along z. The second argument is optional.
  Keep the rounding within the half-depth and the narrowest half-width.

- `.bend({radius, angle})` is a partial revolution around y, centred
  on +x. It has flat ends at ±angle/2. Use 0 < angle ≤ 360. At 360
  it closes into a full revolution. Keep the profile clear of the axis
  for an open tube.
- `.twist({halfDepth, angle})` extrudes along z, turning by the given
  angle from end to end. The drawing stays fixed at z = 0. Positive
  angles turn counterclockwise viewed from +z. Use a positive half-depth.
  Tight twists shorten the march steps and can need more steps.

The [bendTwist scene](../scenes/bendTwist/src/scene.js) has a slider
for each angle. Both use degrees.

```js
const cuff = profile.polygon({sides: 6, radius: 0.235})
    .shell(0.032)
    .bend({radius: 0.72, angle: 275});

const ribbon = profile.box({halfSize: [0.4, 0.04]})
    .twist({halfDepth: 0.9, angle: -180});
```

| Example | Geometry |
| --- | --- |
| `profile.circle({radius: 1})` | Disk centred at the origin |
| `profile.box({halfSize: [1, 2], rounding: 0.1})` | Centred rectangle, rounding optional |
| `profile.triangle({a: [0, 0], b: [1, 0], c: [0, 2]})` | Filled triangle, either winding |
| `profile.polygon({sides: 5, radius: 1})` | Regular polygon, radius to vertices, one face toward +x |
| `profile.segment({a: [-1, 0], b: [1, 0]})` | Finite line segment |
| `profile.arc({radius: 1, halfAngle: 60})` | Arc from −60° to +60° around +x |

Give open curves thickness with `.round(r)`. On a filled shape, `.round(r)`
expands it and `.shell(t)` keeps a wall of width `2*t` around its boundary.
Use `.shell({inward: t})` to keep the outside dimensions of a profile.
Move profiles with `.translate([x, y])` and `.rotate(degrees)` (positive
counterclockwise). All JS angles use degrees, including `halfAngle` (0–180).

Combine profiles with `.union(other)`, `.subtract(other)` or
`.intersect(other)`. The optional `{blend: r}` works in both 2D and 3D.
Zero gives a sharp edge. A positive width blends the two fields where
they differ by less than `r`. A smooth union can grow by up to `r/4` in
field units. Keep the whole slider range nonnegative.
Once in 3D, use the usual shape methods below. For the underlying GLSL see
[plane profiles](shape-library.md#using-a-2d-profile).

### A place setting from two strokes

Run `npm run dev dinner` to open the [dinner scene](../scenes/dinner/src/scene.js).
The plate, bowl, goblet, tumbler and spoon all start with just a thickened
segment or circular arc. Each point in the drawing is `[radius, height]`.

For the tumbler, a horizontal stroke from the axis fills the bottom.
A second stroke leans outward and stops at the rim. Its rounded end
becomes the lip of the glass.

```js
function line(a, b, thickness){
    return profile.segment({a, b}).round(thickness);
}

const bottom = line([0, 0.065], [0.29, 0.065], 0.065);
const wall = line([0.333, 0.065], [0.405, 0.88], 0.022);
const tumbler = bottom.union(wall, {blend: 0.025}).revolve();
```

Try changing the upper endpoint to `[0.333, 0.88]` for straight walls.
The goblet uses the same idea with three strokes joined in the plane,
so a ray crossing from stem to cup stays in glass. The spoon takes a
different route. It stretches a revolved arc into an oval and attaches
the handle with a 3D union.

### Methods

Everything done to a shape is a method on it, and each returns a new shape:

```js
const top = lib.halfSpace({normal: [0, 1, 0]}).translate([0, 0.9, 0]);
const mesa = lib.ball({radius: 1.9})
    .carve({erosion: 0.85, blend: bite})
    .intersect(top, {blend: 0.05});
```

| | method | what it does |
|---|---|---|
| move the point | `.repeat({spacing, limit})` | a grid of copies, `limit` cells out from the middle each way |
| | `.mirror('xz')` | reflect across coordinate planes: `'x'`, `'xz'`, `'xyz'`, ... |
| | `.radial(n, {axis})` | `n` copies round an axis (`'y'` unless given) |
| | `.translate([x, y, z])` | move by the given vector |
| | `.rotate(axis, angle)` | rotate around an axis through the origin, in degrees |
| | `.rotateX(angle)`, `.rotateY(angle)`, `.rotateZ(angle)` | rotate around a coordinate axis, in degrees |
| | `.invert()` | invert in the unit sphere about the origin |
| | `.scale(s)` | scale about the origin by a positive number, a float knob with positive minimum, or three positive factors |
| change the distance | `.round(r)` | subtract r from the field, moving the boundary to d = r |
| | `.shell(t)` or `.shell({inward, outward})` | keep a wall extending `t` on each side, or specify each side separately |
| | `.engrave(cutter, {width, depth})` | cut a V along the zero set of a shape or scalar field |
| | `.crack({scale, width, depth, seed, through})` | cut cellular seams or separate the pieces |
| | `.weather({scale, depth, layers, direction, seed})` | wear away soft layers throughout a solid |
| | `.hammer({scale, depth, seed})` | shallow overlapping strikes with fine ridges |
| | `.flute({direction, spacing, depth})` | evenly spaced parallel grooves |
| | `.carve({scale, depth, octaves, erosion, gain, blend, seed})` | erode with a noise made of spheres |
| | `.displace(field, amp)` | add `amp` times a height field (§8) |
| | `.modify(expr, {grow})` | a change you write yourself (below) |
| two shapes | `.intersect(other, {blend})` | keep the part inside `other` |
| | `.subtract(other, {blend})` | remove the part inside `other` |
| | `.union(other, {blend})` | both as one, optionally blended together |

`other` is any shape, with methods of its own if you like: a grid of holes is
`box.subtract(lib.ball({radius: 0.2}).repeat({spacing: 0.5, limit: [1, 1, 1]}))`.
Move the cutter with its own methods. In the example above the half-space
starts at y ≤ 0. Translating it upward moves the cut to y = 0.9.

### The order is the order things happen

```js
const body = lib.ball({radius: 1})
    .scale([2, 1, 1])
    .rotate([0, 0, 1], 90)
    .translate([3, 0, 0]);
```

This stretches the ball along x, turns the long axis toward y and moves the
centre to (3, 0, 0). Translating before rotating would swing the centre
around the origin too. To place the entire object, including its clip and
material coordinates, call the same methods on the solid or surface.

```js
lib.box({...}).carve({...}).radial(7)     // carve one box, then repeat it: seven identical boxes
lib.box({...}).radial(7).carve({...})     // repeat the box, then carve the whole ring
```

Both are allowed and they are different pictures. The same holds for a cut:
`.repeat(...).intersect(ball)` trims the whole grid to a ball, and
`.intersect(ball).repeat(...)` repeats one trimmed piece.

### Wall thickness

Profiles, shapes and equations use the same rule. A number gives the
width on **each side**. In the two-sided form, an omitted side is zero.

```js
const ball = lib.ball({radius: 1});
ball.shell(0.05)                           // radii 0.95 to 1.05
ball.shell({inward: 0.05})                 // radii 0.95 to 1
ball.shell({inward: 0.02, outward: 0.08})  // radii 0.98 to 1.08

const sheet = varieties.gyroid();
sheet.scale(2).shell(0.05)  // aim for 0.05 on each side
sheet.shell(0.05).scale(2)  // double the wall too, to 0.10 on each side
```

For a signed distance d, the wall keeps −inward ≤ d ≤ outward. Equations
use the [local distance estimate](varieties.md#wall-thickness) before
the marcher shortens its steps. Thin walls on smooth sheets work best.
After a cut, displacement, inversion or nonuniform stretch, `.shell()`
uses the resulting field. Its units can vary across the shape.

### Things worth knowing about particular methods

**Lattices and inversion.** `lib.lattice` fills space with rectangular cells.
The origin is the centre of a cell. Give three positive spacings and the
radii of the wires and vertex beads. Zero hides either part. A material
can test `partData == LATTICE_VERTEX` or `partData == LATTICE_EDGE`.

```js
const grid = lib.lattice({spacing: [2, 2, 2], wire: 0.035, bead: 0.13});
const block = grid.intersect(lib.box({halfSize: [3.2, 3.2, 3.2]}));
const ornament = grid.translate([0.25, 0, 0]).invert();
```

`.invert()` sends p to p/|p|². Translate before inversion to choose which
part of the pattern is near the pole. Scale afterwards to resize the result.
The origin corresponds to infinity and the step tends to zero there.
Features finer than the march tolerance merge near the pole.
See [Inverted Lattice](../scenes/invertedLattice/src/scene.js).

**Repetition and seams.** `.repeat()` folds space into one cell and
`.radial()` folds it into one wedge. Both evaluate one copy per sample.
Use positive spacing and three nonnegative integer limits for a grid.
For example, `limit: [2, 0, 1]` gives five columns and three rows.

The chosen copy must give a safe step even near the seam. A centred
ball works on a grid. For a ring of beads, place one ball on the central
ray of the wedge before calling `.radial()`. Reflection symmetry across
the seam makes the two adjacent distance fields agree there.

An asymmetric shape can fit entirely inside its cell and still be closer
to a point in the next cell. Use separate objects when that matters.
[Twelve trefoils](../scenes/materialPortrait/src/scene.js) shows how to
do this with two short loops. See the [measured example](geometry-audit.md#the-nearest-copy).

**Surface modifiers.** The [workshop](../scenes/modifierWorkshop/src/scene.js)
shows the same dish untouched, shallowly carved, deeply carved and finely carved. Run
`npm run dev modifierWorkshop` to try the controls. Every scene can call the
[modifier functions](../glsl/library/modifiers) directly.

```js
const stone = lib.ball({radius: 1}).carve({scale: 0.12, depth: 0.02, octaves: 2})
```

The [bronze dishes and trefoils](../scenes/modifierStudy/src/scene.js)
compare three cuts on a flat rim and a curved tube. Try these on any solid.

```js
const blank = lib.ball({radius: 1})
const hammered = blank.hammer({scale: 0.12, depth: 0.014, seed: 3})
const ribbed = blank.flute({direction: [3, 1, 0], spacing: 0.085, depth: 0.014})
```

[Hammer](../glsl/library/modifiers/hammer.glsl) sets the spacing of the strikes
with `scale`. Decreasing it while holding depth fixed makes steeper facets.
[Flute](../glsl/library/modifiers/flute.glsl) measures `spacing` along the given
direction, across the grooves. Both take a maximum depth in units of the
input distance field. On a true SDF those are local lengths. On a conservative
estimate, start shallower. The trefoil scales its field by 0.28, so the
study scales the cuts by the same factor.

In [carve.glsl](../glsl/library/modifiers/carve.glsl), `depth` limits the total
cut in units of the original distance field. A cut of size x becomes
`depth*x/(depth+x)`, so shallow marks retain their shape and larger
ones approach the limit smoothly. Zero leaves the shape unchanged.
Omit the limit for full cavities, which can pierce thin walls.

For `.carve()`, `scale` sets the first lattice spacing (default 1).
Every subsequent octave halves the spacing. Change `seed` to shift
the pattern. Set `erosion` from 0 to 1 to vary the largest sphere
radius from zero to 70% of the spacing. Both `blend` and `gain` must
be nonnegative. Zero blend cuts sharp edges. Zero gain leaves just the
first octave.

The closest sphere can have its centre outside the cell. The distance
to the nearest lattice point bounds the search. Add the maximum radius
to that distance and any centre beyond this reach is too far to win.
The shader tightens the search further using the blend width.

To adapt a recipe locally, copy its GLSL
into the scene's helper block and use `.modify()` with the function call.
Rename copied functions and constants if the original file is also used.

**Engraving.** A second shape marks a line wherever its surface crosses the
first. A scalar field can also specify the curves. The groove follows
the points where the field is zero. On the [brass medals](../scenes/engravedMedals/src/scene.js),
the left field combines the two axes and `y = x²` in one cut. The right
field traces `y² = x³ − x + b`.
Separate calls to `.engrave()` keep the complete outline of each cutter.
The [engraving study](../scenes/engravingStudy/src/scene.js) compares
planes, cylinders and a rosette.

```js
const ball = lib.ball({radius: 0.6})
const plane = lib.halfSpace({normal: [0, 0, 1]}).translate([0, 0, 0.12])
const latitude = ball.engrave(plane, {width: 0.025, depth: 0.012})
```

The [V profile](../glsl/library/modifiers/engrave.glsl) measures full width in
the cutter field and depth in the original shape field. These give local
lengths for perpendicular signed distances. At grazing angles the mark
widens. Successive cuts can deepen an intersection. For one continuous
design, combine the lines with the minimum of their absolute distances
and engrave once.

A scalar `field` needs a positive `gradBound`. The generator divides
the value by that bound before cutting. The following circles repeat
every 0.1 units. Distance to the nearest circle changes at most as
fast as the point moves.

```js
const circles = field(glsl`
    float circles(vec3 q){
        float r = length(q.xy);
        return abs(r - 0.1*round(r/0.1));
    }
`, {gradBound: 1})
const bands = ball.engrave(circles, {width: 0.012, depth: 0.006})
```

**Fractures.** The [fracture study](../scenes/fractureStudy/src/scene.js)
compares an untouched surface, shallow cuts, gilded cuts and through cuts.
[crack.glsl](../glsl/library/modifiers/crack.glsl) places one site near each
lattice point and bends the grid. The closest two distances agree along
a seam. Their difference gives a variable gap, so width is approximate.

```js
const seams = {scale: 0.35, width: 0.012, seed: 0.73}
const scored = ball.crack({...seams, depth: 0.026})
const split = ball.crack({...seams, through: true})
```

`scale` sets the cell spacing. A through cut opens the whole seam and
takes no depth. Fragments remain one SDF with one placement. Compare the
same seam at three depths in [Porcelain fractures](../scenes/porcelainFracture/src/scene.js).

The fracture study coats the recessed walls of the cut in gold.
[Kintsugi](../scenes/kintsugi/src/scene.js) shows a flush repair. The middle
bowl uses a through cut. The last bowl uses the intact shape and selects
gold with `.where()` wherever `crackEdge(q, scale, seed) < 0.5 * width`.
Both bowls use the same local coordinates and controls.

**Weathering.** The [study](../scenes/stoneWear/src/scene.js) applies the
same [weather field](../glsl/library/modifiers/weather.glsl) to drilled marble, a
sphere and a torus. Apply it after drilling to wear the bore as well.
Drill last to leave a clean cut.

```js
const stone = lib.ball({radius: 0.6})
const worn = stone.weather({scale: 0.25, depth: 0.04, layers: 0})
const tilted = stone.weather({direction: [2, -1, 1], seed: 3})
```

- `scale` sets the largest noise cell in local units (default 0.25).
- `depth` limits the inward cut in input field units (default 0.042).
  Zero restores the original field. Use less for thin walls and for
  shapes with a scaled distance estimate.
- `layers` runs from 0 for even wear to 1 for pronounced beds (default).
  The normal `direction` defaults to local z. Its length is ignored.
- `seed` shifts the pattern (default 0). The shape and its material
  can use different patterns. Weathering only changes the geometry.

**A custom cut.** The [rope rings](../scenes/ropeRings/src/scene.js) use
two angles specific to a torus. Their [GLSL](../scenes/ropeRings/src/rope.glsl)
lives beside the scene. To try a variation, edit the groove profile there.

```js
import rope from './rope.glsl?raw'

const shape = lib.torus({ringRadius: 0.49, tubeRadius: 0.195})
    .modify(glsl`ropeCut(q, d, 0.49, 9, 24, 0.034)`)
// Include glsl: [rope] in scene({...}).
```

The cut only removes material, so the torus still encloses the result.
The helper divides by a bound on the new slope to keep march steps safe.
Revisit that bound if you change the profile. For outward growth, also
pass `{grow: ...}` as the second argument to `.modify()`.

**`.carve()` against `.displace()`.** Displacing adds a height field to the
distance. The sum is not a distance any more, so every march step is divided
down by how steep the field can be, and the bound is pushed out by how tall it
is. That is affordable only for gentle bumps. Carving uses a smooth maximum that preserves
the larger slope bound. The original shape still encloses the result.
At `gain` of 0.5 or below the marcher can keep its full step and skip
finer octaves once their spheres cannot reach the cut. Above 0.5 the
operator divides by the steepest octave's slope bound.

**`.shell()`** thinner than the tracer can resolve shows as holes. The limit
is about six thousandths at the default marching numbers (§11).

**`.modify(expr, {grow})`** is for a change no method has yet. `expr` is one
`` glsl`...` `` expression giving the new distance from `d` (the distance so
far) and `q` (the point):

```js
lib.ball({radius: 1.0}).modify(glsl`smax(d, 0.45 - length(q.xz), ${bite})`)   // a smooth borehole
lib.gem({size: 1.3}).modify(glsl`min(d, abs(d - ${gap}) - 0.04)`, {grow: 0.64}) // a skin floating off it
```

You promise two things, and nothing can check either:

1. The expression never gives more than the true distance to the surface it
   describes. Smooth minimum and maximum of distances, offsets, and the
   library's `op...` functions qualify. `d + noise(q)` does not: that is
   displacement, and `.displace()` pays for it.
2. The new region lies where the input field `d` is at most `grow`.
   Omit `grow` when the result stays inside the original shape.

For longer expressions, put a helper function beside the scene and pass it
in `glsl`, as in the [rope rings](../scenes/ropeRings/src/scene.js). Shared
surface treatments live in [modifiers](../glsl/library/modifiers/).

---

## 4 · A shape with several regions

A glass and the drink in it are two regions from one evaluation. Such a shape
is one GLSL function with an `out float` for each region, and its object takes
`materials:`, one for each:

```js
solid('cocktail', {
    at:    [-1.0, 0.1, -1.2],
    shape: lib.filledCocktailGlass({radius: 1.0, height: 1.0, thickness: 0.1, base: 0.3, level: 1/3}),
    materials: {
        glass:  glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),
        liquid: glass({absorb: drinkColour, ior: 1.2}),
    },
}),
```

The regions are named `<object>_<region>` (`cocktail_glass`). Their order in
the function is their order in the scene, inner to outer, so the first owns a
wall they share. Such a shape takes no methods, since there is no one distance
to change; it is placed by its object, with `rotate` and `scale` if wanted.

### A shape of your own, beside the scene

A one-off shape is a `.glsl` file in the scene's `src/` folder, imported as
text. It is written exactly as a library shape is:

```glsl
// src/tumbler.glsl
void tumblerDistance(vec3 p, out float cup, out float drink){
    float outer  = cylinderDistance(p, 1.1, 1.38, 0.08);
    float cavity = cylinderDistance(p - vec3(0.0, 0.3, 0.0), 0.95, 1.2, 0.05);
    cup   = max(outer, -cavity);
    drink = max(cavity, p.y - 0.5);
}

float tumblerBound(vec3 p){ return cylinderSlab(p, 1.25, 1.45); }
```

```js
import tumblerSource from './tumbler.glsl?raw';
const {tumbler} = shapes(tumblerSource);
...
solid('tumbler', {shape: tumbler(), materials: {cup: ..., drink: ...}}),
```

The file may call anything in the shared library. It may take parameters like any shape, so one
file can serve several objects.

---

## 5 · GLSL inside a scene file

Whole functions live in `.glsl` files. What is written inside `scene.js` is
short: an expression for a material's value, a bound, a field, a few helper
functions.

| where | what it is | what it may read |
|---|---|---|
| a material's value | one expression | `q`, the shape's data (§6) |
| `material:` as a whole | statements that return a `Material` (§6) | `p`, `q`, `n`, the shape's data |
| `bound:` | one expression | `q` |
| `.modify(expr)` | one expression | `d`, `q` |
| `field(...)` | a whole function of `vec3 q` | |
| the scene's `glsl: [...]` | whole functions, written out ahead of the objects | |

`q` is the point in the object's own coordinates. In a material that means
turned and stretched with the object, so a pattern rides it. In a `bound:` it
is the point seen from the object's position only, not turned: write a bound
that holds whichever way the object is turned, such as a sphere about its
centre. `p` is the world point.

`${...}` inserts a number, boolean, array, knob, field or another
`` glsl`...` `` fragment. An array of two to four numbers gives a vector.
Four columns of four numbers give a `mat4`, as in a
[Descartes seed](apollonian-packings.md#from-four-signed-bends).
Interpolate knobs and fields so the generator can include their declarations.

```js
const ripple = glsl`${amplitude} * sin(q.x)`;
```

Writing just `amplitude` inside the template gives the generator plain
text. It cannot discover the knob from that text. For an imported GLSL
function, pass the knob as a function argument through the shape or
formula constructor. Handwritten GLSL scenes still declare their uniforms
in settings and use their names directly.

To keep a computed constant readable in the generated code, give it its
name. `${{latticeHalf}}` writes `/*latticeHalf*/vec3(...)`.

```js
const latticeHalf = limit.map(l => spacing*l + beadRadius);
bound: glsl`boxDistance(q, ${{latticeHalf}})`,
```

---

## 6 · Materials

A material is a collection of properties. Start with `material({...})` or
a preset such as `marble()`. Both support the same [edits](#editing-a-material).
For example, `marble().with({transmit: 1, ior: 1.4, meanFreePath: 0.1})` keeps the veins and lets light scatter
inside the stone.

### Creating a material

To start from scratch, give `material()` the properties you want in one object.

```js
import {material} from '../../../js/scenegen/index.js';

const porcelain = material({
    diffuse: [0.9, 0.8, 0.65],
    gloss: 0.12,
    roughness: 0.08,
    transmit: 0.75,
    ior: 1.45,
    meanFreePath: 0.08,
    scatter: 1,
});

const satin = porcelain.with({roughness: 0.26});
```

`material()` accepts the same properties as `.with()` plus an optional `name`.
Omitted properties keep the tracer defaults. Set `transmit` to let light
enter a scattering material. For a preset with those defaults already
chosen, use `subsurface()`.

Use `pigment` to multiply a pattern's surface color. Use `tint` with
`depth` for absorption as light travels through the interior.

```js
const jade = marble({pigment: [0.09, 0.86, 0.49]});
const translucent = jade.with({
    transmit: 0.8, ior: 1.4, meanFreePath: 0.17,
    tint: [0.4, 0.9, 0.6], depth: 0.52,
});
```

Each of the twelve procedural finishes has a matching
[pattern](material-fields.md#patterns-and-finishes). Use `walnut()` as a
complete material or `patterns.walnut().color` when you only need its color.

Import these presets from `js/presets/index.js`. Use any one of the following
expressions as the `material` of a solid.

```js
matte({diffuse: [0.5, 0.3, 0.12]})
gloss({diffuse: [0.08, 0.3, 0.45]})
metal({specular: metals.gold})
glass()
glass({tint: [0.3, 0.8, 0.6], depth: 2})
subsurface({tint: [0.95, 0.8, 0.6], meanFreePath: 0.08})
```

| Preset | Defaults |
|---|---|
| `matte()` | Neutral gray, linear RGB 0.5 in each channel |
| `gloss()` | Same gray, `gloss: 0.06`, `roughness: 0.22` |
| `metal()` | Silver, `gloss: 1`, `roughness: 0.12` |
| `glass()` | Clear, `ior: 1.5` |
| `subsurface()` | White scattering body, `ior: 1.4`, `meanFreePath: 0.1`, `scatter: 1` |

### Editing a material

Every preset returns a material. Each edit returns a new material, so the
original and all its variations can appear together in one scene.

```js
const stone = marble({width: 0.055, scale: 1.6});
const polished = stone.with({gloss: 0.17, roughness: 0.065});
const shade = polished.with({transmit: 1, ior: 1.4, meanFreePath: 0.095});

const clear = glass();
const tinted = clear.with({tint: [0.08, 0.73, 0.65], depth: 1});
const frosted = tinted.with({roughness: 0.38});
```

[Gloss strength](../scenes/lacquerGloss/src/scene.js) builds a lacquer with
`material()` and varies one property. [One marble, three finishes](../scenes/marbleFinishes/src/scene.js)
uses `.with()` to polish a marble preset and shows two edits side by side.
[Gold-rimmed porcelain](../scenes/porcelainTeacup/src/scene.js) adds a second
material at the lip of the cup.

Pass pattern controls like vein width and grain scale to the constructor.
Use `.with({gloss: 0.2, roughness: 0.1})` to replace those two properties.
Any earlier expression or slider on either property goes away. Everything
else stays the same.

### Material properties

The same key works in `material({roughness: 0.2})` and `stone.with({roughness: 0.2})`.
These are the [tracer defaults](../glsl/tracer/interact/material.glsl)
for a new `material()`. Presets supply their own starting values.

| Key | Default | Effect |
| --- | --- | --- |
| `diffuse` | `[1, 1, 1]` | Tints diffuse and transmitted light |
| `specular` | `[1, 1, 1]` | Tints reflections |
| `gloss` | `0` | Sets the minimum fraction of light reflected |
| `roughness` | `0` | Blurs reflections and refraction |
| `transmit` | `0` | Sets the fraction of remaining light that crosses the surface |
| `ior` | `1` | Sets the interior index of refraction |
| `meanFreePath` | `0` | Sets the average distance between scattering events. Zero disables scattering. |
| `scatter` | `1` | Controls how far a scattering event turns the ray |
| `absorb` | `[0, 0, 0]` | Sets RGB absorption coefficients per scene unit |
| `emit` | `[0, 0, 0]` | Emits light at the surface |
| `glow` | `[0, 0, 0]` | Emits light per unit distance inside the solid |
| `bump` | `null` | Perturbs the shading normal using `{pattern, depth}` |

Both `material()` and `.with()` also accept `{tint, depth}` as shorthand
for `absorb`. Choose one representation per call. See [optical properties](#optical-properties).

### Selecting a material

`.where(mask, replacement)` selects the **whole material**, including its
interior and bump. The last matching mask wins. For gold over porcelain,
use the gold surface and keep the porcelain interior under the rim.

```js
const gold = metal({specular: metals.gold});
const gilding = material({surface: gold.surface, medium: porcelain.medium});
const cup = porcelain.where(rim, gilding);
```

An edit before `.where()` changes just the original finish. An edit after
it reaches every branch, including the fallback and any metal flecks in
lapis. Edit handwritten GLSL directly.

### Updating an older scene

| Former spelling | Current spelling |
| --- | --- |
| `marble({tint: rgb})` | `marble({pigment: rgb})` |
| `glow({emit})` | `material({transmit: 1, glow: emit})` |
| `stone.roughness(x)` | `stone.with({roughness: x})` |
| `clear.absorption({tint, depth})` | `clear.with({tint, depth})` |
| `stone.bump(null)` | `stone.with({bump: null})` |
| `stone.bumpMap` | `stone.bump` |
| `stone.subsurface()` on a plain finish | `stone.with({transmit: 1, ior: 1.4, meanFreePath: 0.1})` |
| `stone.transparent()` on a plain finish | `stone.with({transmit: 1, ior: 1.5})` |
| `choose([rim, gold], [stripe, blue], clay)` | `clay.where(stripe, blue).where(rim, gold)` |

When converting `choose()`, reverse the masks to preserve priority.
For existing interiors, set `meanFreePath: 0` to stop scattering. Setting
`transmit: 0` closes the surface and leaves the medium intact. To reuse
a single finish on a sheet or backdrop, omit the medium entirely.

```js
const sheet = material({surface: stone.surface, bump: stone.bump}).with({transmit: 0});
```

### Optical properties

The `metals` table gives linear RGB reflectance at normal incidence for
`gold`, `copper`, `brass`, `bronze`, `silver`, `aluminum`, `iron` and `chrome`.

For glass and subsurface bodies, **tint is the fraction of light left after
traveling a distance of `depth`**. It is linear RGB in [0, 1]. Depth defaults
to one scene unit. At twice the distance, each channel retains the square of
its tint. For scattering, use the total distance traveled through the body,
which can be longer than its thickness. See the [subsurface example](../scenes/subsurface/src/scene.js)
for live tint, depth and scattering controls.

The shorthand uses `absorbFor(tint, depth)`. For direct control, pass
`absorb` alone, as in `glass({ior: 1.52, absorb: [0.03, 0.005, 0.02]})`.
A depth slider must stay positive. Custom GLSL expressions must keep
their own values in range.

Use `light({emit})` for a luminous surface and `material({transmit: 1, glow})`
for a luminous volume. The low-level form `material({surface: {...}, medium: {...}})`
also works. Keep the nested records separate from the flat property list.
See the
[material model](material-system.md) for the physics.

Use `glass` for a uniform index (a number or knob) and `gradedIndex` for
an index that varies with local position `q`. The latter defaults to zero
absorption. Keep other surfaces outside a graded-index object. A bent
ray follows only that object's boundary. See [Curved light](curved-light-scenegen.md).

```js
material: gradedIndex({ior: glsl`sqrt(max(2.0 - dot(q, q)/9.0, 0.0))`})
```

A positive `meanFreePath` gives the average distance between scattering
events in scene units. Shorter flights make the material milkier.
**Zero switches scattering off.** A tiny positive value gives frequent
scattering, so keep a slider's minimum above zero for a smooth transition.
For clearer material, increase the distance between events.

`scatter` controls how much each event turns the ray. Zero keeps it going
straight and one gives every direction equal chance. Fog uses the same
two controls.

`roughness` blends a reflection or refraction toward a diffuse direction
on the same side of the surface. Like `scatter`, it is a linear mixing
weight. The tracer normalizes the result to get a unit direction.

For older scenes, rename `mfp` to `meanFreePath` and `blur` to `scatter`.
Square the old blur and roughness values once, including any saved slider
values, to keep the previous mixing weights. The old `scatterAtSurface`
field is gone. For an example of a thin milky layer, see how the beer
scene shortens the mean free path near the top of the glass.

Set surface properties directly on a preset. `glass`, `gradedIndex` and `subsurface`
take `roughness`, `gloss` and `transmit`. The optional `name` appears as a
comment in the generated GLSL.

```js
const clear = glass({ior: 1.5, absorb: [0.8, 0.3, 0.05], roughness: 0.01});
const frosted = material({
    name: 'frosted',
    surface: {...clear.surface, roughness: 0.3},
    medium: clear.medium,
});
```

Presets return ordinary values. To migrate a scene, replace `.withSurface()`
and `.withInterior()` with direct arguments or spread the fields as above.
In handwritten GLSL the members are `m.surface` and `m.medium`.

**A value need not be a constant.** It may be an expression of `q`, worked
out afresh at every hit ([material-fields.md](material-fields.md)):

```js
material: gloss({
    diffuse:   glsl`mix(vec3(0.40, 0.13, 0.07), vec3(0.80, 0.76, 0.70), ${rockTone}(q))`,
    gloss:     0.02,
    roughness: glsl`mix(0.70, 0.32, ${rockTone}(q))`,
}),
```

An expression may call the noise and pattern functions in
`glsl/tracer/math/noise.glsl`, a `field()`, a function from the scene's
`glsl:` list, and whatever the shape says about the point (`faceData`,
`cellData`, ...: [shape-data.md](shape-data.md)).

For contours, grids, checkers, colour ramps, cyclic palettes and point
inlays, see [reusable patterns](material-fields.md#reusable-patterns).

**`.where(mask, replacement)`** selects a complete material at each hit.
Start with the base and add details in order. The last matching mask wins.
The base and every intermediate result remain reusable.

```js
const uv = glsl`4.0*q.xz`;
const floor = slate()
    .where(checker(uv), ivory)
    .where(grid(uv, {width: 0.03}), brass);
```

The brass lines cross both colors of square. The mask can be a boolean
GLSL expression, a pattern such as `patterns.lapis().pyrite`, or a bool knob.
Use ordinary JavaScript to make a choice that is fixed when building a scene.
The [inlay](../scenes/gildedWalnut/src/scene.js) and [lens chart](../scenes/gradedLens/src/scene.js)
show a single mask and overlapping masks respectively.

When each object has its own finish, choose it in JavaScript.
[Twelve trefoils](../scenes/materialPortrait/src/scene.js) places the same
shape in three rows and calls `finish({scale})` once per knot. Every finish
gets local coordinates centred on its own knot. For different finishes on
one object, [Colored pencils](../scenes/coloredPencils/src/scene.js) uses
`.where()` to expose wood and pigment through the lacquer.

**A material may be written out by hand**, as the body of its GLSL function:

```js
material: glsl`
    Material m = defaultMaterial();
    m.surface.diffuse   = someColour(q);
    m.surface.roughness = 0.3;
    return m;
`,
```

A material made of values is this same body, written for you. The generator
cannot read a hand-written one, which has two consequences:

- It cannot tell whether the inside scatters, so it assumes it might, and the
  walk through a scattering interior is compiled into the scene. Nothing runs
  unless a ray enters one.
- An index of refraction that varies from point to point bends light only
  when it is the `ior` of a material made of values
  ([curved-light-scenegen.md](curved-light-scenegen.md)). Written by hand it
  is read once at the surface and the object is ordinary glass.

---

## 7 · Knobs

For a menu, give an integer knob a `choices` array with a label for every
integer from min to max and step 1. For example,
`knob('paintMode', {type: 'int', choices: ['Gaussian', 'Mean'], value: 0})`
sends 0 or 1 to GLSL. The labels only affect the panel.


A knob is a control in the panel, declared where it is used and written
wherever a number goes:

```js
const rockAmp = knob('rockAmp', {label: 'Displacement', min: 0, max: 0.6, step: 0.005, value: 0.28});
```

Its options are `type` (`'float'` unless given; also `'int'`, `'bool'`,
`'color'`, `'vec2'`), `label`, `min`, `max`, `step`, `value` and `group`.
`value` is where it starts. The default range is 0 to 1. The default step is
0.01 for floats and 1 for integers. Use `group: 'Lighting'`, for example, to
put related knobs in a collapsible section of the Scene tab. The default
group (`'scene'`) stays visible. The studio's Room section starts folded
when the scene has other controls.

Declare a knob in the scene or in a reusable preset. Each scene collects
the controls it uses in declaration order. Two objects can share a knob.
Remove the last object that uses it and the control disappears.

The panel saves the value in `settings.js` as `values: {rockAmp: 0.31, ...}`.
**Save to Scene** writes every control's current value. When the scene
loads, each knob starts at its saved value if it has one. New knobs use
the starting value from their declaration.

A saved value left behind by a renamed knob, or of the wrong kind for its
knob, is ignored with a warning in the console, and the next save drops it.

Use `${amount}` in GLSL templates to reference the knob. Its settings key
stays `amount` and the generated uniform is `ptKnob_amount`. A scene has one
control per key. Reserve the `ptKnob_` prefix for generated code.

---

## 8 · Fields and displacement

A field is one named GLSL function of a point, so that one function can drive
several things. The rock's height displaces its surface and colours it, and
the two cannot drift apart because they are the same function:

```js
const rockHeight = field(glsl`
    float rockHeight(vec3 q){
        return fbm2(${rockFreq}*q) - 0.5;
    }
`, {gradBound: glsl`max(2.33*abs(${rockFreq}), 1e-6)`, range: [-0.5, 0.5]});

shape: lib.ball({radius: 2.0}).displace(rockHeight, rockAmp),
```

A field is written into GLSL as `${rockHeight}(q)`.

`gradBound` (how steep it can be) and `range` (its lowest and highest value)
are both required for displacement. The generator divides the displaced
field by `1 + abs(amp)*gradBound` and uses `abs(amp)` times the largest
absolute value in the range to bound the result. The presets supply both
pieces of information.

```js
const rockHeight = fbm2Height('rockHeight', rockFreq);
```

Both noise presets accept a number or a numeric knob. Negative frequency
mirrors the pattern. The [slope bounds](material-fields.md#displacement-bounds)
use the absolute frequency, with a small positive minimum so a constant
field is also safe to use with `.engrave()`.

### Bump mapping

For fine surface detail, put `bump` on the material. The [wood and stone
presets](material-fields.md#two-ways-to-build-a-stone-preset) with built-in
height patterns take a depth directly, as in `walnut({bump: 0.002})`.
Add [`textured: true`](material-fields.md#texture-and-bump) for varied roughness and darker wood pores.

For a custom finish, supply a scalar field or a GLSL height expression
and a depth. The [sake set](../scenes/sakeSet/src/scene.js) uses one
pattern for the dimples and the glaze that pools in them.

```js
const pits = glsl`(fbm2(19.0*q) - 0.5)`;
const glaze = gloss({
    diffuse: glsl`vec3(0.1,0.4,0.3) * (1.0 - ${pits})`,
    roughness: glsl`0.2 - 0.1 * ${pits}`,
    bump: {pattern: pits, depth: 0.002},
});
const bead = solid('bead', {shape: lib.ball({radius: 1}), material: glaze});
```

The tracer estimates the slope in the tangent plane at the hit. Write
the pattern in local coordinates `q` or world coordinates `p` so it can be
sampled at neighboring points. Positive depth makes high values look
recessed. Keep slopes moderate, especially at grazing angles. The pattern
needs no slope or range bounds because it never enters the distance field.

### Sharing a pattern with geometry

For real grooves, cut the shape explicitly. The [engraving study](../scenes/engravingStudy/src/scene.js)
uses the same distance to a rosette for the cutter and the gold inlay.

```js
const gilded = jade.where(glsl`${flower}(q) < 0.5*${width} && ${depth} > 0.0`, gold);
const medallion = solid('medallion', {
    shape: coin.engrave(flower, {width, depth}),
    material: gilded,
});
```

Engraving divides the field by its positive `gradBound`. The rosette's
bound is one. For other bounds use the same division in the material
when comparing against the cut width. For a continuous height field,
use `shape.displace(field, amplitude)`, which also needs a finite `range`.
Finish local transformations before cutting, then place, rotate or scale
the whole solid so the pattern stays aligned.

---

## 9 · Bounds

A bound is something cheap that is never larger than the true distance. The
marcher asks it first and only evaluates the shape when the ray is near. It
matters for expensive shapes; a plain sphere needs none.

Bounds are worked out for you:

- a library shape's own `<name>Bound` is used, at the moved point after
  `.repeat()`, `.mirror()`, `.radial()`, `.translate()`, `.rotate()`, `.invert()` or `.scale()`
- `.engrave()`, `.crack()`, `.hammer()`, `.flute()`, `.weather()`, `.carve()` and `.subtract()` keep the bound of the shape they cut
- `.round()`, `.shell()` and blended unions drop inherited bounds. The marcher
  can always evaluate the shape directly
- `.displace()` derives a bound from the field they act on
- `.intersect()` and `clip:` can supply a fresh enclosure, such as a ball
  around a shelled variety
- a hard `.union()` takes the nearer of the two bounds
- an object's `rotate` and `scale` are applied to its bound too

A `bound:` written on the object replaces all of that (§5 says what its `q`
is). Traced lights and backdrops take no march bound.

---

## 10 · Varieties

A variety draws a level set of a smooth formula. The default level is zero
([varieties.md](varieties.md)):

```js
import {varieties, formulas, variety} from '../../../js/scenegen/index.js';
import source from './tangle.glsl?raw';

const {tangle} = formulas(source);

varieties.kummer({view: 'affine'}).scale(kummerScale)
tangle({params: {c}}).scale(tangleScale)
variety('x^3 + y^3 + z^3 - 3*a*x*y*z', {params: {a}})
```

Use `varieties.schwarzP({level: 0.25})` to draw the field at 0.25.
The level can also be a float knob. A `solid` fills the region below the level.
A `surface` draws the sheet itself. To make a wall with an open rim,
use `.shell(t).intersect(cut)` in a `solid`. Clipping is optional.
Here we draw only the part of the Barth sextic inside a ball.

```js
surface('barth', {
    shape: varieties.barthSextic({view: 'affine'}).scale(varScale),
    clip: lib.ball({radius: 1.9}),
    front: ..., back: ...,
})
```

---

## 11 · Sheets, nesting, fog, sky, marching

**A sheet** is a surface with two faces and no inside. Light crosses it
without bending, and what is on either side is whatever the sheet sits in:

```js
surface('bubble', {
    at:    [1.6, 1.3, -1.2],
    shape: lib.ball({radius: 1.3}),
    front: gloss({diffuse: frontTint, gloss: sheetGloss, roughness: 0.2}),     // the outside
    back:  gloss({diffuse: backTint,  gloss: sheetGloss, roughness: 0.2}),
})
```

`front` is the side the distance is positive on. Each face is a material,
written as an object's is. A sheet has no inside, so a face sets only the
surface: one that sets the inside (`ior`, `absorb`, `meanFreePath`, ...) is refused.
Any shape will do: a clipped sheet stops at the cut
with no cap over it, and a shelled one is two sheets, the inner and outer
face of the skin.

**Nesting is said, not worked out.** An object inside another's solid says
so, and is listed first:

```js
solid('core',  {nestedIn: 'shell', ...}),
solid('shell', {...}),
```

The order tells the tracer which material a point belongs to. For
subsurface scattering, `nestedIn` excludes the core from the shell's
interior. Straight rays test both walls independently.

**Fog** is a medium for the open air:

```js
ambient: fog({meanFreePath: fogMeanFreePath, scatter: 0.49}),
```

**The sky** belongs to the scene. Omit it for a dark background or use
one of these two forms. Each RGB triple is an sRGB color in the range 0–1.

```js
sky: {type: 'solid', color: [0.18, 0.22, 0.28]}
// or
sky: {type: 'gradient', top: [0.75, 0.85, 1], bottom: [0.16, 0.12, 0.08]}
```

**Marching numbers**, for the rare scene that needs them:

```js
march: {epsilon: 0.00005, maxDist: 20, maxSteps: 2000}   // each optional
```

Almost nothing should set these. The defaults (0.001, 100, 2000) are right for
solid shapes. They exist for fractals: at the default epsilon the marcher
stops on the thin haze around a limit set and reads it as a wall, and a finer
one lets it through to the detail. `maxDist` is also the length at which a
ray gives up, which fades an endless landscape into sky.

For a scattering solid with holes or cavities, use `march: {interior: 'march'}`.
A flight through a [jade bangle](../scenes/jadeBangles/src/scene.js) can end
inside the opposite wall. [Checking along the flight](marching.md#flights-inside-scattering-solids)
lets the ray find the first exit. Convex solids can keep the cheaper default.

For very thin details, `march.normalEpsilon` sets the normal sampling
radius independently. Twin Cities uses 0.00003 because a bridge near
the floor can be narrower than the default sampling radius of 0.0002.

The tracer derives `HIT_TOLERANCE` from the marching settings. The default
is 0.003. If no object's surface is within this tolerance, the ray continues
in its current medium ([marching.md](marching.md)).

---

## 12 · Presets

Use `environment: studio()`, `environment: windowRoom({table})`,
`environment: room({center, half})` or `environment: rakingLight()`. The last
puts a strip across a tabletop reflection to reveal relief and variations in
roughness. See [Slate relief](../scenes/slateRelief/src/scene.js).
Use `environment: backlitTable()` for thin translucent objects on a table
at y = 0. Look from +z toward the origin, as in the
[porcelain cups](../scenes/porcelainTeacup/src/scene.js).

Each preset supplies `environment` (one or more traced entries), optional `lights`
and optional `sky`. Explicit scene lamps are added to preset lamps. An explicit
scene sky overrides the preset sky. A single backdrop or an array of backdrops
and presets also works. Only one preset may supply a sky.

The tracer finds the nearest lamp or backdrop first. That distance limits
how far it marches your subjects. Keep plinths and other sculpted props in
`objects`, as in [Principal Gallery](../scenes/principalGallery/src/scene.js).

A preset is a plain JS function that returns entries, shapes, fields or
materials, written once and imported anywhere. They are in `js/presets/`, one
file per subject:

- `studio()` (a seamless backdrop, two lamps and side panels)
- `portraitStudio()` (three softboxes and a backdrop, with an optional floor)
- `windowRoom({table})` (a tabletop, two windows and partial walls)
- `backlitTable()` (a dark tabletop with a broad light above and behind it)
- `room()` (the six-walled box and its knobs; change one with
  `knobs: {roomLight: {max: 3}}`), `sphereLight()`, `quadLight()`, `fog()`
- the material presets and the `metals` table
- `fbmHeight`, `fbm2Height`: height fields with their steepness filled in
- [Bump mapping](#bump-mapping) for fine detail and [sharing a pattern with geometry](#sharing-a-pattern-with-geometry) for real cuts
- the named Kleinian boxes and the six regular 4-polytopes

A preset uses only what a scene file can use. When a pattern turns up in
several scenes it becomes a preset. If one cannot be written that way, the
vocabulary is missing something, and that is a question about the vocabulary.

### A glowing object

Build a lamp as ordinary geometry. Give the bulb or filament a luminous
surface. Rays that reach it collect its light, including rays reflected
from nearby objects. The bulb can share the lamp's position and transforms.

```js
const bulb = solid('bulb', {
    at: [0, 2.67, 0],
    shape: lib.ball({radius: 0.46}),
    material: light({emit: [27, 14.715, 6.345]}),
});

export default scene({
    objects: [base, shade, bulb],
    environment: studio(),
});
```

See the [opal lamp](../scenes/opalLamp/src/scene.js) for a sphere and
[the Edison bulb](../scenes/edisonBulb/src/scene.js) for a coiled filament.
For light emitted throughout a volume, use `material({transmit: 1, glow: emit})` as in
[Light and glow](../scenes/emissionStudy/src/scene.js).

### Sphere lights and softboxes

```js
import {sphereLight, quadLight} from '../../../js/presets/index.js';

const lights = [
    sphereLight({name: 'key', at: [-4,6,3], radius: 2, power: 9}),
    quadLight({
        name: 'strip', at: [5,4,2], power: 3, color: [0.8,0.9,1],
        u: [0,3,0], v: [0,0,1],
    }),
];
```

Pass this array as `lights` to `scene()`. The panel is centred at `at`.
Its corners are `at ± u ± v`. Here it stands six units tall and two
deep. Tilt the half-edges to rotate it. Nonparallel edges also allow a
skew parallelogram. Both sides emit. The normal follows `cross(u,v)`
and turns toward the arriving ray for shading.

Both presets multiply `color` by `power` to set emitted radiance. Enlarging
a panel increases its apparent size and the light it delivers. The
**Aim at Lights** switch samples both kinds on diffuse bounces.

### Advanced · Aiming at the bulb

A small, bright bulb can be hard for diffuse rays to find. To sample it
directly, replace the SDF bulb with one `sphereLight`. A lamp helper can
keep its parts together and return the two lists to the scene.

```js
function lamp(base, shade) {
    const bulb = sphereLight({
        name: 'bulb',
        at: [0, 2.67, 0],
        radius: 0.46,
        color: [1, 0.545, 0.235],
        power: 27,
    });
    return {objects: [base, shade], lights: [bulb]};
}

export default scene({
    ...lamp(base, shade),
    environment: studio(),
});
```

Supply each bulb once. The studio adds its own lamps. For a larger scene,
combine lists with `objects: [desk, ...fixture.objects]` and
`lights: [fill, ...fixture.lights]`. Aiming can reduce noise when the light
is visible from a diffuse surface. A shade that blocks most paths can
make aiming less useful. Use **Aim at Lights** to compare.

### Switching both versions in one shader

[Aiming at the bulb](../scenes/bulbSampling/src/scene.js) uses the same
[lamp and studio fills](../scenes/opalLamp/src/scene.js) in both modes.
Leave **Render → Aim at Lights** on. In **Scene**, switch **Aim at bulb**
and compare the grain on the desk at equal sample counts.

One boolean knob controls both paths. With the knob off, the bulb is a
normal sphere SDF. With it on, the distance function returns `maxDist`
and the traced lamp supplies both the hit and the aiming target.
The switch resets the image and keeps the compiled shader.

`sphereLight`, `quadLight` and `trace.*` accept an optional boolean knob
as `enabled`. A disabled entry has no intersection and takes no slot in
the active light table. Setting power to zero leaves the geometry in place.

### Inside a lighting preset

Most scenes only need a preset. To arrange your own surfaces, use
`trace` from `js/scenegen/index.js`. Each constructor returns a complete
entry for `environment` or `lights`. For example, [Ground plane](../scenes/groundPlane/src/scene.js)
uses a single plane.

```js
const floor = trace.halfSpace('floor', {
    normal: [0, 1, 0],
    material: matte({diffuse: [0.54, 0.48, 0.4]}),
});
```

`trace` offers `halfSpace`, `box`, `ball`, `quad`, `room`, `roomPanel` and
`cove`. Each takes a position `at`, shape parameters and a surface material.
A `roomPanel` shares the room's center and half sizes. Its `outward` axis
selects the lit face, for example `[0, 1, 0]` for the ceiling.
[Build a studio](../scenes/buildStudio/src/scene.js) pairs a cove with
three lamps. See the [shape library](shape-library.md#3--what-a-shape-file-holds)
for the GLSL behind these entries.

### Window light

Use `windowRoom` for a still life on y = 0, centered near the origin.
Look toward the subject from positive z. Supply the tabletop material and
assign the preset to `environment`.

```js
import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {glass, oak, windowRoom} from '../../../js/presets/index.js';

export default scene({
    objects: [
        solid('orb', {at: [0,1.001,0], shape: lib.ball({radius: 1}), material: glass()}),
    ],
    environment: windowRoom({table: oak({scale: 1.2}), power: 6, fill: 2.5, windowZ: -1.5}),
});
```

The **Daylight** controls adjust the warm window on the left (`power`)
and the cooler window on the right (`fill`). Both range from 0 to 16.
Move the left window and its frame along z with `windowZ`. Negative values
move the window behind the subject. Use `size` to scale all distances
together, including `windowZ`. Keep the camera inside the wall at z = 13
times `size`.

Each window is one rectangular light that the tracer can aim at. Two dark
strips in front of the left light divide its reflection into four panes.
The plaster panels return light into the shadows. The open parts of the
room see a sky gradient. All of this is generated in the scene, with no
environment image. See [Perfume](../scenes/perfume/src/scene.js) and
[Honey pot](../scenes/honeyPot/src/scene.js).

### A tabletop studio

Import `studio` from `js/presets/index.js` and assign it to `environment`.
It supplies both `lights` and `environment`.

```js
export default scene({
    objects: [ball],
    environment: studio(),
});
```

Place a unit ball at [0, 1, 0] and look from positive z toward the ball.
The floor curves up into the walls. A warm key shines from the left,
a cool rim from behind on the right, and two tall quad lights fill the
shadows. Both softboxes share the Fill control.
Adjust each light and the backdrop color in the Studio group.

For a ball of radius 2 centered at the origin, use
`environment: studio({floor: -2, size: 2, color: [0.04, 0.08, 0.12]})`.
`floor` is the world y coordinate. `size` scales the room and lights
together. The studio extends 14 sizes toward positive z. Like the box room,
the [rounded backdrop](../glsl/library/shapes/trace/cove.glsl)
uses the far ray intersection, so an outside camera sees through the near wall.
The normal points from the hit to the nearest point of the inner box. See [studio](../scenes/studio/src/scene.js) and
[honeycombMarble](../scenes/honeycombMarble/src/scene.js).

### Photographing a sculpture

Use `environment: portraitStudio({size: 1.8})` for a suspended object at the
origin. Set `size` to roughly the radius of the subject. A broad window on the
left and two narrow reflections on the right describe its curvature. Start
with the camera near the positive z axis. Adjust `key`, `rim` and `fill` to
change the panel powers, and `color` to tint the paper behind the object.

Supply `floor` to curve the backdrop under the sculpture. The floor is at
that world y coordinate. Build any pedestal in `objects` as in the
[Clebsch cubic](../scenes/clebschLines/src/scene.js). For a glass sphere
on a tabletop, see the [Roman surface](../scenes/romanJade/src/scene.js)
for how to seat the sphere on a ring and place a sheet inside it.

---

## 13 · Mistakes

A mistake in a scene file is refused with a message that says where it is,
what is wrong and what to write. It shows in the error box on the page. What
is caught: a key or option that does not exist (a misspelling), something
required left out, a value of the wrong kind, two things with one name, or
a shape with several regions given the wrong materials.

What is not caught is anything inside your GLSL. That goes to the GLSL
compiler, whose error shows in the same box.

---

## 14 · When you write new GLSL

Include each new shared GLSL file in [library.glsl](../glsl/library/library.glsl)
after the functions it calls. Scene-local files and variety equations stay
outside this list.

| you add | you write | anything else? |
|---|---|---|
| a shape | a function `<name>Distance(vec3 p, ...)` in a file under `glsl/library/shapes/sdf/` ([shape-library.md](shape-library.md)) | no: `lib.<name>` exists |
| a shape for one scene | the same, in the scene's `src/` folder | `shapes(source)` in the scene (§4) |
| a formula for a variety | a plain float function in `glsl/library/shapes/varieties/`, or beside the scene | no ([varieties.md](varieties.md)) |
| a constant material | a function in the scene or in `js/presets/materials.js` | no |
| a procedural material | a color function beside the scene or in `glsl/library/materials/` | use `proceduralColor()` for RGB or [`recipe()` for a finish](material-fields.md#make-a-scenes-own-recipe) |
| a reusable surface modifier | a function in `glsl/library/modifiers/` with its slope and extent bounds | optionally add a method in `js/scenegen/shapes.js` ([generator.md](generator.md) §4.5) |
| a new field of the material model | the field in the `Surface` or `Medium` struct, and what the tracer does with it | nothing in the generator: the fields are read from the structs |
| a noise or pattern function | the function in `glsl/tracer/math/noise.glsl` | to displace with it, a preset in `js/presets/fields.js` giving `{gradBound, range}` |
| an operator | a function in `glsl/library/shapes/ops/` | no: `.modify()` and shape files can call it |
| a method on shapes | the operator, as above, with its effect on the bound worked out in its comment | a few lines in the `Shape` class of `js/scenegen/shapes.js` ([generator.md](generator.md) §4.5) |
| a pattern several scenes share | a preset in `js/presets/` | no |
