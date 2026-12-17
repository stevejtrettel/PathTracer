// Pair the four disks on the real axis by complex reciprocals.
// The two planes outside the strip become spheres under every nonempty word.
void tideDistance(vec3 p, float radius, float twist, int depth, out float north, out float south){
    float scale = 1.0;
    for(int i = 0; i < depth; ++i){
        float c = clamp(floor(p.x) + 0.5, -1.5, 1.5);
        vec3 v = p - vec3(c, 0, 0);
        float r2 = dot(v, v);
        if(r2 >= radius*radius || scale > 50000.0) break;
        float k = radius*radius/max(1e-12, r2);
        // Opposite directions have identical complex numerators.
        float a = abs(c) > 1.0 ? twist : -twist;
        p = k*vec3(mat2(cos(a), sin(a), sin(a), -cos(a))*v.xy, v.z) - vec3(c, 0, 0);
        scale *= k;
    }
    float gap = length(p - vec3(clamp(floor(p.x) + 0.5, -1.5, 1.5), 0, 0)) - radius;
    if(scale == 1.0){
        // Omit the two seed planes from the picture. Near a disk boundary
        // use its two first images to avoid a spurious shell at the fold.
        float c = clamp(floor(p.x) + 0.5, -1.5, 1.5);
        float a = abs(c) > 1.0 ? twist : -twist;
        vec3 axis = vec3(sin(a), -cos(a), 0);
        vec3 delta = p - vec3(c, 0, 0);
        north = 0.48*min(max(0.018, gap), length(delta - 0.5*radius*axis) - 0.5*radius);
        south = 0.48*min(max(0.018, gap), length(delta + 0.5*radius*axis) - 0.5*radius);
        return;
    }
    float stepCap = max(0.065, gap);
    north = 0.44*min(stepCap, radius - p.y)/scale;
    south = 0.44*min(stepCap, radius + p.y)/scale;
}
