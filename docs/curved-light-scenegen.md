# Curved light in scenegen: media as objects with a varying IOR

How the scene generator emits variable-index (graded-index) media — black holes
and lenses — over the engine's ODE marcher. This is the authoring layer for the
physics in [curved-light-blackhole.md](curved-light-blackhole.md): that file is
the *engine* contract (how `odeMarch` bends light); this file is the *scenegen*
contract (what a `scene.js` writes and what is generated from it).

## Choosing the index

Use `glass` for a uniform index. A knob can change the index between
frames while keeping it constant throughout the object. Use `gradedIndex`
for a function of local position `q`. In [the two cubes](../scenes/indexCubes/src/scene.js),
the left index is 1.5 everywhere. The right cube uses the same black hole
profile as [blackholeCube](../scenes/blackholeCube/src/scene.js). For
distance `r` from the center, the index is `(1 + mass / r)²`. The code
limits the denominator to a minimum of 0.0001 to avoid division by zero.
At zero mass the right cube matches the surrounding air. Raise **Mass**
to see the gold stripe wrap around the central shadow.

A Luneburg lens uses another radial profile.

```js
solid('lens', {
    at: [0, 3, 0],
    shape: lib.ball({radius: 3}),
    material: gradedIndex({
        ior: glsl`sqrt(max(2.0 - dot(q, q)/9.0, 0.0))`,
    }),
})
```

The index falls from √2 at the center to 1 at the rim. In air the
boundary therefore contributes no refraction. All the bending happens
inside the lens.

Both presets fill the same `Material`. In a custom `material()`, a GLSL
expression for `medium.ior` selects curved light. The generator uses that
expression at the boundary and along the ray. It needs one field for the
whole region, so a `.where()` branch or a face of a `surface()` cannot
supply it. A handwritten material body runs only at the boundary.

## Why per-region, not a global field

A single global index field cannot express two different media in one scene. The
engine keys the field to the region instead:

```glsl
bool  isMedium(int id);              // is this region a curved medium?
float indexFieldOf(int id, vec3 p);  // its index n(p), 1.0 = vacuum
```

so a lens and a black hole (or two holes with different masses) are just two
medium objects. `odeMarch` reads which region the ray is traversing off
`path.region` — the state the engine **already** carries for the subsurface walk
("am I still inside THIS region?") — and integrates that region's field. Carrying
the region *id* and deriving the field (`indexFieldOf(path.region, p)`) is the
house rule, the same one `iorRatio` follows ("DERIVED, not stored … a cached copy
is one more thing that can disagree").

## What is generated

For each such region `<name>`, the expression becomes a function of its own,
written ahead of the objects so that everything after can call it:

```glsl
float indexField_lens(vec3 q){
    return sqrt(max(2.0 - dot(q, q)/9.0, 0.0));
}
```

and two entries among the lists:

```glsl
bool isMedium(int id){ return id == ID_LENS; }

float indexFieldOf(int id, vec3 p){
    if(id == ID_LENS){ return indexField_lens(p - LENS_P); }
    return 1.0;
}
```

The `indexField_<name>` function is the **single source**. `indexFieldOf` calls
it (for `odeMarch`), and the region's own material sets its `ior` to the same
call. That is the dynamic-IOR wall: Snell at the surface matches the eikonal
inside, with nothing written twice:

```glsl
Material material_lens(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gradedIndex
    m.surface.transmit = 1.0;
    m.medium.ior       = indexField_lens(p - LENS_P);
    return m;
}
```

The field is read in the object's own coordinates, so it turns with a turned
object.

Plus:
- The generated scene defines `SCENE_HAS_MEDIA` beside `isMedium` and
  `indexFieldOf`. This enables the ODE solver and the curved-ray branch of
  `stepForward`.
- **The boundary is always marched.** A straight ray approaching a lens
  uses `abs(sdf_lens(p))` in `sdf_Scene`. Once inside, the bent ray follows
  the signed field of the lens through `sdfOf` to find the exit.

## The engine side (for reference)

`odeMarch` (glsl/tracer/trace/odeMarch.glsl) reads `int reg = path.region` and
integrates `indexFieldOf(reg, ·)`. `stepForward` switches to it when
`isMedium(path.region)`. `path.region` is set to the entered object on transmit
(scatter.glsl) and at frame start by `regionAt` (so a camera *inside* a medium
starts curving immediately). The field is fixed for the traversal because
`path.region` only changes at a surface crossing — which is exactly where
`odeMarch` exits — so `∇n` stays smooth across the wall for free.

## The author's responsibilities (what can't be checked)

1. **The field must be smooth and real a little PAST the region's own boundary** —
   do not clamp it to 1 at the wall. `odeForce` central-differences `∇n`; a
   value-cliff at the wall bands. (Luneburg's `max(2 − (r/R)², 0)` stays real to
   `r = R√2`; the black hole's `(1+M/r)²` is smooth everywhere.) The region's sdf,
   not a discontinuity in `n`, is what confines the curving.
2. **Media must not overlap or touch within an ODE stencil width** — the
   per-traversal field assumes only one region's field matters near its own wall.
   None of the current scenes come close.
3. **Keep other surfaces outside a graded-index medium.** Curved rays
   test only that medium's own boundary. They will miss any immersed
   objects, including marched shapes and sheets.

## The four scenes

| scene | field | boundary |
|---|---|---|
| `blackhole` | `(1+M/r)²` in a big sphere | n≈1 at the far wall (seamless), camera inside |
| `blackholeMulti` | `(1+ΣM/rᵢ)²` in a big sphere | same; the sum is one expression |
| `luneburg` | `√(2−(r/R)²)` in a sphere | n=1 at the rim (index-matched), back-lit room |
| `blackholeCube` | `(1+M/r)²` in a box | n≫1 at the wall → genuine refraction + TIR |

The "global" black holes are media in a large sphere (radius 40): big enough that
`n ≈ 1` at the wall. (The adaptive step reaches the far wall in ~180 steps, well
inside `maxMarchSteps`.) There is no truly-unbounded case and no
zero-region scene — every medium is a bounded object.

## What is NOT built

- A truly global (unbounded) field — deliberately dropped; a large bounding shape
  is the honest, self-consistent truncation (`n→1` at infinity).
- `blackHole({mass, at})` / `luneburg({at, radius})` **presets** — content over
  this mechanism, a later stage. Each scene is currently the raw field expression.

Fog (`ambient:`) is a separate thing: a medium for the open air, with a
constant index ([scene-authoring.md](scene-authoring.md) §11).
