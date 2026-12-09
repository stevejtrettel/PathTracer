//---------------------------------------------------------------------
// THE PATH TRACER
// the whole shader, top to bottom, in the order it is put together.
//
// two lines are filled in when the shader is built
// (js/shaderData/buildTraceShader.js):
//     #pragma generated     the marching constants and the knob uniforms
//     #pragma scene         the scene's own code, generated from its scene.js
//
// everything defined above a line can be used below it.
//---------------------------------------------------------------------

#pragma generated


//--- 1 · setup: nothing here knows about rays yet ---------------------
#include 1Setup/uniforms.glsl
#include 1Setup/math.glsl
#include 1Setup/dualNumbers.glsl
#include 1Setup/random.glsl
#include 1Setup/sky.glsl
#include 1Setup/spectral.glsl

//--- 2 · space: rays, how they bend, where they start -------------------
#include 2Space/geometry.glsl
#include 2Space/physics.glsl
#include 2Space/camera.glsl

//--- 3 · materials: what a ray carries and what it meets -----------------
#include 3Materials/material.glsl
#include 3Materials/fields.glsl
#include 3Materials/path.glsl
#include 3Materials/aimLights.glsl
#include 3Materials/scatter.glsl
#include 3Materials/updatePath.glsl

//--- the shapes every scene gets (the rest come with the scene) ----------
#include ../shapes/_vocabulary.glsl


#pragma scene


//--- 5 · scene: at a hit, which object, and what is behind it ------------
#include 5Scene/scene.glsl

//--- 6 · trace: moving the ray ------------------------------------------
#include 6Trace/raymarch.glsl
#include 6Trace/raytrace.glsl
#include 6Trace/odeMarch.glsl
#include 6Trace/ambient.glsl
#include 6Trace/stepForward.glsl
#include 6Trace/mediumWalk.glsl
#include 6Trace/pathTrace.glsl
#include 6Trace/debugPass.glsl

//--- one pixel of one frame ---------------------------------------------
#include main.glsl
