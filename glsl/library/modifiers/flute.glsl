// Parallel round-bottomed grooves. The direction measures distance
// across the grooves. The maximum slope is pi*depth/spacing.
float opFlute(vec3 p, float d, vec3 direction, float spacing, float depth){
    float t = dot(p, direction)/spacing;
    float h = 0.5 - 0.5*cos(6.28318531*t);
    return (d + depth*h)/(1.0 + 3.141593*depth/spacing);
}
