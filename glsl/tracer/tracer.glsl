//---------------------------------------------------------------------
// THE PATH TRACER
// the whole shader, top to bottom, in the order it is put together.
//
// two lines are filled in when the shader is built
// (js/shaderData/buildTraceShader.js):
//     #pragma generated     the knob uniforms, and the marching numbers a scene may set
//     #pragma scene         the scene's own code, generated from its scene.js
//
// everything defined above a line can be used below it.
//---------------------------------------------------------------------

#pragma generated

#include uniforms.glsl
#include constants.glsl


//--- math: no rays yet ---------------------------------------------------
#include math/math.glsl
#include math/random.glsl
#include math/noise.glsl
#include math/dualNumbers.glsl

//--- rays: what a ray is, how it bends, where it starts ------------------
#include rays/vector.glsl
#include rays/frame.glsl
#include rays/physics.glsl
#include rays/camera.glsl
#include rays/spectral.glsl

//--- interact: what a ray meets, and what it picks up there --------------
#include interact/material.glsl
#include interact/path.glsl
#include interact/sky.glsl
#include interact/scatter.glsl
#include interact/updatePath.glsl
#include interact/roulette.glsl
#include interact/aimLights.glsl

//--- the shapes every scene gets (the rest come with the scene) ----------
#include ../shapes/_vocabulary.glsl


#pragma scene


//--- trace: moving the ray through the scene -----------------------------
#include trace/hit.glsl
#include trace/raymarch.glsl
#include trace/raytrace.glsl
#include trace/odeMarch.glsl
#include trace/ambient.glsl
#include trace/stepForward.glsl
#include trace/mediumWalk.glsl
#include trace/pathTrace.glsl
#include trace/debugPass.glsl

//--- one pixel of one frame ----------------------------------------------
#include main.glsl
