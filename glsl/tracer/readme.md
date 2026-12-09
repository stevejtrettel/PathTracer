# The trace shader

**`tracer.glsl` is the whole shader, top to bottom.** It is a list of
`#include`s in the order they are joined, so reading it tells you everything the
tracer contains and what can see what: anything above a line can be used below it.

Two of its lines are not includes. `js/shaderData/buildTraceShader.js` fills
them in when the shader is built:

- `#pragma generated` — the marching constants (`EPSILON`, `maxDist`,
  `AT_THRESH`, ...), any scene switches, and a uniform for every knob (camera,
  render, and the scene's own).
- `#pragma scene` — the scene's own code, GENERATED from its `src/scene.js` by
  `js/scenegen/`. No scene GLSL is hand-written. It supplies, for the tracer:

  ```glsl
  const int N_OBJ;   float gSDF[N_OBJ];
  void     sdfAll    (vec3 p);                                   // every object's sdf at p
  Vector   normalOf  (int id, vec3 p);
  Material materialOf(int id, vec3 p, inout Vector n, bool front);
  Medium   mediumOf  (int id, vec3 p);
  bool     isSheet   (int id);
  float    sdf_Scene  (Vector tv);                               // everything that is marched
  float    trace_Scene(Vector tv);                               // exact intersections
  ```

  The full list is at the top of `5Scene/scene.glsl`. To read what a scene
  generates: `npm run gen <scene>`, or `render-tests/goldens/<scene>.glsl`.

The last include is `main.glsl`: one pixel of one frame, and `main()`.

The numbered stages:

- **1Setup** — math helpers, the dual-number engine for varieties, the random
  number streams, the sky, spectral dispersion.
- **2Space** — tangent vectors and frames (geometry), reflection, refraction
  and Fresnel (physics), the camera.
- **3Materials** — the material MODEL (`material.glsl`: the `Surface` and
  `Medium` structs and their defaults), the noise and pattern functions that
  material values read (`fields.glsl`), the hit and path state (`path.glsl`),
  the scatter event at a surface (`scatter.glsl`, `aimLights.glsl`), and
  picking up colour along the path (`updatePath.glsl`). No material is defined
  here: materials are JS bundles (`js/presets/`), and each object's material
  function is generated.
- **5Scene** — the classifier: at a hit, which object's boundary this is and
  what is on the other side, from the objects' sdfs.
- **6Trace** — raymarch and raytrace, stepping to the next hit, curved-light
  transport, the ambient medium, the subsurface walk, the bounce loop, and the
  debug views.

(There is no stage 4: the scene's code sits between 3 and 5.)

The separate **accumulate/** and **display/** shaders are their own programs:
accumulate blends each new frame into the running average; display tone-maps
and gamma-corrects the accumulated image to the screen.
