// A scene defines a flag alongside each optional function it supplies.
// An empty intersection group reaches the sky. With no lamps,
// diffuse scattering samples the hemisphere without aiming at a light.

#ifndef SCENE_MARCH
float sdf_Scene(vec3 p){ return maxDist; }
#endif

#ifndef SCENE_QUADS
int numQuadLights(){ return 0; }
QuadLight lightQuad(int i){ return QuadLight(vec3(0.), vec3(0.), vec3(0.)); }
#endif

#ifndef SCENE_SPHERES
int numSphereLights(){ return 0; }
SphereLight lightSphere(int i){ return SphereLight(vec3(0.), 0.); }
#endif

int numLights(){ return numSphereLights() + numQuadLights(); }
