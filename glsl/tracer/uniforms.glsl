// UNIFORMS
// The knob uniforms (aperture, fov, maxBounces and the scene's own) are
// written at the top of the shader by js/shaderData/buildShaders.js.

uniform vec2 resolution;
uniform vec3 skyTop;
uniform vec3 skyBottom;

// the camera pose
uniform mat3 facing;
uniform vec3 location;

// the running average, and which view to draw
uniform highp sampler2D previousImage;
uniform highp sampler2D previousNormal;
uniform float sampleNumber;
uniform int view;
