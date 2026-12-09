//-------------------------------------------------
//Constants
//-------------------------------------------------

//(pi under two names: some shape files use the lowercase one)
const float PI = 3.14159265;
const float pi = PI;

//somewhere to put an out-parameter you do not need
float trashFloat;


//-------------------------------------------------
//Marching  (docs/marching.md)
//-------------------------------------------------
// three numbers come before this file, in the generated lines at the top of
// the shader, because a scene may set its own:
//     EPSILON         how close to a surface counts as a hit
//     maxDist         how far a ray travels before it is the sky
//     maxMarchSteps   the most steps one march may take
// everything below is fixed, or worked out from those.

//how far to back off from a surface, or push off one. this is EPSILON,
//but never finer than a float can place a point
const float GEO_EPS = max(EPSILON, 0.00002);

//raymarch.glsl: each step is MARCH_RELAX times the safe radius, and the hit
//tolerance grows by MARCH_CONE for each unit marched
const float MARCH_RELAX = 1.2;
const float MARCH_CONE  = 0.005;

//hit.glsl: a point this close to an object's surface counts as on it.
//worked out from the numbers above so that it always covers anywhere the
//marcher can stop
const float AT_THRESH_MARGIN = 1.2;
const float AT_THRESH = AT_THRESH_MARGIN*GEO_EPS*(2. + MARCH_CONE*maxDist);

//an object with a bounding volume switches from the bound to its real sdf
//this close to the bound. bigger than EPSILON, so a bound is never itself hit.
const float BOUND_MARGIN=0.05;
