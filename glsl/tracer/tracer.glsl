// THE PATH TRACER
// the whole shader, top to bottom, in the order it is put together.
//
// two lines are filled in when the shader is built
// (js/shaderData/buildShaders.js):
//     #pragma generated     the knob uniforms, and the marching numbers a scene may set
//     #pragma scene         scene.glsl or the GLSL generated from scene.js
//
// everything defined above a line can be used below it.

#pragma generated

#include uniforms.glsl
#include constants.glsl

// --- math: no rays yet ---------------------------------------------------
#include math/math.glsl
#include math/random.glsl
#include math/noise.glsl

// --- rays: what a ray is, how it bends, where it starts ------------------
#include rays/ray.glsl
#include rays/physics.glsl
#include rays/camera.glsl
#include rays/spectral.glsl

// --- interact: what a ray meets, and what it picks up there --------------
#include interact/material.glsl
#include interact/path.glsl
#include interact/sky.glsl
#include interact/updatePath.glsl
#include interact/roulette.glsl

// --- shared math, shapes, modifiers and materials ----------
#include ../library/library.glsl

// --- diffuse light sampling uses the quad footprint from the library -----
#include interact/lightSampling.glsl
#include interact/aimLights.glsl
#include interact/scatter.glsl

#pragma scene
#include sceneDefaults.glsl

// --- trace: moving the ray through the scene -----------------------------
#include trace/hit.glsl
#include trace/raymarch.glsl
#include trace/raytrace.glsl
#include trace/odeMarch.glsl
#include trace/ambient.glsl
#include trace/firstBoundary.glsl
#include trace/mediumWalk.glsl
#include trace/stepForward.glsl
#include trace/pathTrace.glsl
#include trace/visibleSurface.glsl
#include trace/surfaceView.glsl
#include trace/opticalView.glsl
#include trace/marchView.glsl

// --- one pixel of one frame ----------------------------------------------
#include ../accumulate/accumulate.glsl
#include main.glsl
