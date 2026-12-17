# The material system

A material pairs a surface finish with the medium inside a solid. The
renderer picks one event at each surface (reflect, transmit or scatter
diffusely) from Fresnel reflectance computed from the media on both sides.

Companions: [material-fields.md](material-fields.md) (materials that vary over
a surface), [generator.md](generator.md) §6 (how a scene's material becomes
GLSL), [curved-light-blackhole.md](curved-light-blackhole.md). The July 2026
design, including ideas that were not kept, is in
[history/material-system-plan.md](history/material-system-plan.md).

Scene authors [create a material](scene-authoring.md#creating-a-material)
with one object of properties or start from a preset. The generator maps
those keys to the two records below. `emit` sets `surface.emit` and `glow`
sets `medium.emit`. See the
[property table](scene-authoring.md#material-properties) for defaults and
the [design study](history/material-api-study/README.md) for a lamp comparison.

## The model

Two structs in `glsl/tracer/interact/material.glsl`:

```glsl
struct Surface{ vec3 diffuse, specular, emit;
                float roughness, gloss, transmit; };
struct Medium { float ior; vec3 absorb, emit;
                float meanFreePath, scatter; };
struct Material{ Surface surface; Medium medium; };
```

The file also defines the defaults, `surfaceAlbedo` and `absorbFor`. Both
diffuse and transmitted rays pick up `surface.diffuse` at the boundary. For
glass colored by absorption, leave that tint white.

Materials are defined in JS as bundles of values for those fields and emitted
as `defaultMaterial()` plus assignments (generator.md §6). Named materials are
in `js/presets/materials.js`. Example recipes are in `glsl/library/materials/`.

## Events at a surface

`interact/scatter.glsl` chooses one of three events:

- **Specular.** Reflection, with probability from Fresnel reflectance,
  raised to at least `gloss`. The tint is `surface.specular`, which whitens
  toward grazing angles.
- **Transmit.** Of the light not reflected, the fraction `transmit` passes
  through, refracted by Snell's law. The ray takes on the medium behind the
  surface. Beyond the critical angle all light reflects. Inside frosted glass
  the clear fraction reflects and the rest scatters.
- **Diffuse.** The remainder bounces in a cosine-weighted direction, tinted
  by `surface.diffuse`.

Fresnel is evaluated from the refractive indices of the media on both sides of
the interface. A lacquer is a layer of glass: a body nested in a clear shell
(`scenes/bottleTorusClearcoat`), which gets the interfaces right from inside
and under liquid.

**Roughness** blends the mirror reflection, or the refraction, toward the
diffuse direction on its own side of the surface with weight `roughness`.
Fresnel uses the true normal.

**Aimed bounces.** A diffuse bounce may aim at a sphere or quad light
(`interact/aimLights.glsl`), with a toggle on the Render tab. This is the one
place a sampling weight appears.

## Media

One surface loop handles both sides of glass and scattering solids. A walk
(`trace/mediumWalk.glsl`) takes cheap flights inside a region and stops at its
boundary. The next surface bounce handles emission, reflection and
transmission. See [the engine](scene-system.md#the-engine-built-in-glsltracer).

Scattering uses the same two parameters in solids and fog. A positive
`meanFreePath` sets the average flight length independently of `maxDist`.
The default, zero, switches scattering off. Absorption and emission still
apply. `scatter` blends the incoming direction toward a random unit vector
before normalization. See [volume fields](material-fields.md#volume-fields)
for the entry approximation.

## Interfaces and unclaimed hits

`trace/hit.glsl` works out both sides of every interface from the objects'
sdfs ([scene-system.md](scene-system.md)); nothing sets an interface by hand.
A hit with `path.hit.objectID == ID_NONE` is unclaimed, and the ray continues
in its current medium.
