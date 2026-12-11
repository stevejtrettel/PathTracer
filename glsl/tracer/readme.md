# The trace shader

**`tracer.glsl` is the whole shader, top to bottom.** It is a list of
`#include`s in the order they are joined, so reading it tells you everything the
tracer contains and what can see what: anything above a line can be used below it.

Two of its lines are not includes. `js/shaderData/buildTraceShader.js` fills
them in when the shader is built:

- `#pragma generated` — the three marching numbers a scene may set
  (`EPSILON`, `maxDist`, `maxMarchSteps`), any scene switches, and a uniform
  for every knob (camera, render, and the scene's own). The other constants
  are in `constants.glsl`.
- `#pragma scene` — the scene's own code, GENERATED from its `src/scene.js` by
  `js/scenegen/`. No scene GLSL is hand-written. It supplies, for the tracer:

  ```glsl
  const int N_OBJ;   float gSDF[N_OBJ];
  void     sdfAll    (vec3 p);                                   // every object's sdf at p
  float    sdfOf     (int id, vec3 p);                           // one object's sdf at p
  Material materialOf(int id, vec3 p, inout vec3 n, bool front);
  bool     isSheet   (int id);
  float    sdf_Scene  (vec3 p);                                  // everything that is marched
  float    trace_Scene(Ray ray);                                 // exact intersections
  ```

  The full list is at the top of `trace/hit.glsl`. To read what a scene
  generates: `npm run gen <scene>`, or `render-tests/goldens/<scene>.glsl`.

The last include is `main.glsl`: one pixel of one frame, and `main()`.

The folders, in the order the list joins them:

- **math/** — math helpers, random numbers, and noise/patterns (`noise.glsl`).
  Nothing here knows about rays. (Dual numbers for equation surfaces live in
  `glsl/shapes/dualNumbers.glsl` beside `variety.glsl` and are included on demand.)
- **rays/** — a ray and how it moves (`ray.glsl`), reflection, refraction and
  Fresnel (`physics.glsl`), the camera, and wavelengths (`spectral.glsl`).
- **interact/** — what a ray meets and what it picks up there: the material
  model (`material.glsl`: the `Surface` and `Medium` structs), the hit and
  path state (`path.glsl`), the sky, the scatter at a surface (`scatter.glsl`,
  `aimLights.glsl`), picking up colour (`updatePath.glsl`), and ending dim
  paths (`roulette.glsl`). No material is defined here: materials are JS
  bundles (`js/presets/`), and each object's material function is generated.
- **trace/** — moving the ray through the scene: at a hit, which object this
  is and what is on the other side (`hit.glsl`), raymarch and raytrace,
  stepping to the next hit, curved light, fog, the subsurface walk, the bounce
  loop, and the debug views.

`uniforms.glsl` (the inputs), `constants.glsl` and `main.glsl` sit beside `tracer.glsl`.

The separate **accumulate/** and **display/** shaders are their own programs:
accumulate blends each new frame into the running average; display tone-maps
and gamma-corrects the accumulated image to the screen.
