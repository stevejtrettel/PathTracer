# Follow one light path

Start with [main.glsl](main.glsl). For Render, each fragment traces one
sample for one pixel. RGB holds the running average of the light. Alpha
holds the latest first hit distance for the camera controls.

1. [cameraRay](rays/camera.glsl) samples a point in the pixel and a point
   on the lens, then turns the ray into world coordinates.
2. [initializePath](interact/path.glsl) starts the radiance at zero
   and the throughput at one. The camera may be inside an object, so `cameraPath`
   looks up its medium before the first step.
3. [pathTrace](trace/pathTrace.glsl) runs the bounce loop. Each bounce
   starts with [stepForward](trace/stepForward.glsl). The ray picks up
   absorption and glow as it travels. If it reaches the sky, we add the
   sky color and finish.
4. At a boundary, [readSurface](trace/hit.glsl) fills `path.hit` for a
   subject and `landOnEnvironment` does the same for a lamp or backdrop. The
   `front` region is the one we came from. Transmission takes us into
   the `back` region. A sheet has the same region on both sides.
5. [emitFromSurface](interact/updatePath.glsl) adds the surface's own light.
   Then [scatter](interact/scatter.glsl) chooses reflection, transmission
   or a diffuse bounce. [Roulette](interact/roulette.glsl) gives dim paths
   a chance to stop and increases the weight of those that survive.

Two colors are worth watching through the loop. `path.radiance` is the sum
we will return. `path.throughput` is the weight applied to the next light we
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

For a straight ray, `trace_Lights` and `trace_Environment` find the nearest
lamp or backdrop. Camera rays skip the lamp list when `cameraVisibleLights`
is off. Each view explicitly identifies the first ray. Rays after a surface
bounce or a scattering event in fog always test the lamp list.
The marcher checks `sdf_Scene` for a closer subject. Its
[`MarchResult`](../../docs/marching.md#reading-a-march-result) records the
distance, status and step count.

- `MARCH_CLEAR` means the ray reached the lamp, backdrop or sky.
  For a lamp or backdrop, `environmentSurface` supplies its normal and finish.
- `MARCH_HIT` means a subject is closer. The tracer clears the environment ID.
  `readSurface` calls `sdfAll(p)` to identify the surface and the regions
  on either side. `sdfOf(id, p)` samples one region for the normal, and
  `materialOf` returns its surface and interior.
- `MARCH_EXHAUSTED` ends the path. The final step is unverified, so using
  its distance for shading could let light through a blocker.
