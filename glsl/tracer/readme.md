# Follow one light path

Start with [main.glsl](main.glsl). For Render, each fragment traces one
sample for one pixel. RGB holds the running average of the light. Alpha
holds the latest first hit distance for the camera controls.

1. [cameraRay](rays/camera.glsl) samples a point in the pixel and a point
   on the lens, then turns the ray into world coordinates.
2. [initializePath](interact/path.glsl) starts the pixel at black and the
   path weight at one. The camera may be inside an object, so `cameraPath`
   looks up its medium before the first step.
3. [pathTrace](trace/pathTrace.glsl) runs the bounce loop. Each bounce
   starts with [stepForward](trace/stepForward.glsl). The ray picks up
   absorption and glow as it travels. If it reaches the sky, we add the
   sky color and finish.
4. At a surface, [readSurface](trace/hit.glsl) fills `path.hit`. The front
   is the side we came from. The back is the side we would enter by
   transmission. A sheet has the same medium on both sides.
5. [emitFromSurface](interact/updatePath.glsl) adds the surface's own light.
   Then [scatter](interact/scatter.glsl) chooses reflection, transmission
   or a diffuse bounce. [Roulette](interact/roulette.glsl) gives dim paths
   a chance to stop and increases the weight of those that survive.

Two colors are worth watching through the loop. `path.pixel` is the sum
we will return. `path.light` is the weight applied to the next light we
find. A red filter changes the weight. It leaves light we already collected
alone.

## How the ray travels

- [Straight rays](trace/raytrace.glsl) find the nearest exact intersection,
  then [march](trace/raymarch.glsl) the distance field up to that point.
  In [fog](trace/ambient.glsl), a particle may interrupt the flight.
- [Scattering solids](trace/mediumWalk.glsl) use a random walk until the
  ray reaches a boundary.
- [Curved rays](trace/odeMarch.glsl) follow a changing refractive index
  through a lens or around a black hole.

[Surface views](trace/surfaceView.glsl) stop at the first hit.
[March diagnostics](trace/marchView.glsl) measure the straight ray.
[Through optics](trace/visibleSurface.glsl) follows reflections and
transmissions at ideal interfaces, recording tint and the visible surface
normal together. The path keeps its wavelength and skips roulette.
Different rays can reach different surfaces, so we average signed normals
without normalizing the result. [Optical Preview](trace/opticalView.glsl)
uses a shorter version of the same walk.

[Accumulation](../accumulate/accumulate.glsl) runs at the end of each draw.
The [display shader](../display/display.glsl) maps the selected image to
the screen.

## How the shader is assembled

[tracer.glsl](tracer.glsl) lists the includes in dependency order.
[buildShaders.js](../../js/shaderData/buildShaders.js) fills two gaps.

- `#pragma generated` supplies the knob uniforms and
  marching settings. See [constants.glsl](constants.glsl) for how they
  affect surface lookup.
- `#pragma scene` supplies the geometry and materials from `src/scene.glsl`
  or the generator output for `src/scene.js`. Run `npm run gen -- glassball` to inspect a small example.

A scene declares each optional function with a `#define` in its GLSL.
[sceneDefaults.glsl](sceneDefaults.glsl) fills in missing intersection
and light sampling functions. See [scene authoring](../../docs/scene-authoring.md).

There are two ways to find a distance. `trace_Scene(ray)` finds
exact intersections and `sdf_Scene(p)` returns the nearest unsigned distance to a marched boundary.
`trace_Environment` tests lamps and backdrops against the nearest exact
subject and returns the winning ID. When the ray reaches that surface,
`environmentSurface` supplies its normal and shading directly.
At a subject landing, `sdfAll(p)` fills `gSDF` with individual object distances.
`sdfOf(id, p)` samples just one object for the normal, and `materialOf`
returns its surface and interior.
