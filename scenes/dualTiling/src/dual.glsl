// AC runs from a face center to the midpoint of its edge.
// BC is half an edge of the heptagon.
float dualDistance(vec3 p, float width, float lift){
    float bound = max(length(p.xy) - 0.986, abs(p.z - lift) - 1.7*width);
    if(bound > 0.0001) return bound;
    H2Triangle t = h2Triangle(7, 3, 2);
    vec3 v = h2Fold(h2Disk(p.xy), t);
    float s = 0.5*(1.0 - dot(p.xy, p.xy));
    float wire = length(vec2(h2DiskStep(p.xy, h2LineDistance(v, t.b)), p.z-lift)) - width*s;
    float pearl = length(vec2(h2DiskStep(p.xy, h2PointDistance(v, t.A)), p.z-lift)) - 3.4*width*s;
    return max(bound, 0.8*min(wire, pearl));
}
