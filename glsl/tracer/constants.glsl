// Constants

// (pi under two names: some shape files use the lowercase one)
const float PI = 3.14159265;
const float pi = PI;

// Marching  (docs/marching.md)
// three numbers come before this file, in the generated lines at the top of
// the shader, because a scene may set its own:
//     EPSILON         how close to a surface counts as a hit
//     maxDist         how far a ray travels before it is the sky
//     maxMarchSteps   the most steps one march may take
// everything below is fixed, or worked out from those.

// Use a small floor for surface offsets when a scene asks for very fine detail.
const float GEO_EPS = max(EPSILON, 0.00002);

// The marcher takes a relaxed step and checks for overshoot on the next one.
// The hit tolerance grows with distance along the ray.
const float MARCH_RELAX = 1.2;
const float MARCH_CONE  = 0.005;

// Surface lookup allows for the widest march tolerance, the incoming
// offset and a 20% margin for numerical error.
const float HIT_TOLERANCE = 1.2*GEO_EPS*(2. + MARCH_CONE*maxDist);

// Near a bounding volume, switch to the object's own distance field.
const float BOUND_MARGIN = 0.05;
