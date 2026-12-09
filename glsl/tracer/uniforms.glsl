
//-------------------------------------------------
//Uniforms
//-------------------------------------------------

uniform vec3 iResolution;
uniform sampler2D sky;
uniform bool skyLinear;   //image sky already linear (.hdr) — else sRGB-encoded (.jpg)
uniform int skyMode;      //0 image · 1 solid · 2 gradient
uniform vec3 skyColor1;   //solid color / gradient top
uniform vec3 skyColor2;   //gradient bottom
uniform mat3 facing;
uniform vec3 location;
uniform float frameNumber;

//the knob uniforms (aperture, fov, maxBounces, scratch1..4, and the scene's
//own) are written at the top of the shader by js/shaderData/buildTraceShader.js

uniform bool renderPanel;
uniform float numPanels;
uniform float panelToRender;
