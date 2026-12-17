// Unit inversion exchanges the central ball with the exterior.
// The mirror has squared radius 2, so adjacent corner balls touch.
float cubicFoamDistance(vec3 p, float skin, int steps){
    float r2 = dot(p, p);
    if(r2 >= 1.0) return sqrt(r2) - 1.0 - skin;
    return cubicCavityDepth(p, 2.0, 1.0, steps, 0.0) - skin;
}
