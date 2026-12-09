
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


//-------------------------------------------------
//Constants
//-------------------------------------------------


// constants
//(pi under two names: some shape files use the lowercase one)
const float PI = 3.14159265;
const float pi = PI;
//the marching constants (EPSILON, maxDist, maxMarchSteps, ...) are written at
//the top of the shader too, since a scene may set its own. see docs/marching.md

//an object with a bounding volume switches from the bound to its real sdf
//this close to the bound. bigger than EPSILON, so a bound is never itself hit.
const float BOUND_MARGIN=0.05;

//somewhere to put an out-parameter you do not need
float trashFloat;
