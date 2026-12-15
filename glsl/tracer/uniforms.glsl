// Uniforms

uniform vec2 iResolution;
uniform vec3 skyTop;
uniform vec3 skyBottom;
uniform mat3 facing;
uniform vec3 location;

// the knob uniforms (aperture, fov, maxBounces, and the scene's own) are
// written at the top of the shader by js/shaderData/buildShaders.js
