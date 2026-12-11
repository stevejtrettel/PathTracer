
//-------------------------------------------------
//Uniforms
//-------------------------------------------------

uniform vec2 iResolution;
uniform sampler2D sky;
uniform int skyMode;      //0 image · 1 solid · 2 gradient
uniform vec3 skyColor1;   //solid color / gradient top (linear RGB)
uniform vec3 skyColor2;   //gradient bottom (linear RGB)
uniform mat3 facing;
uniform vec3 location;
uniform float frameNumber;

//the knob uniforms (aperture, fov, maxBounces, and the scene's own) are
//written at the top of the shader by js/shaderData/buildTraceShader.js
