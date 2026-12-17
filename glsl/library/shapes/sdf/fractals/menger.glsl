// Menger sponge, after Inigo Quilez. Size is the half-width of the cube.
// A point is in a tunnel when at least two coordinates are in the
// middle third. Equivalently, the middle of |x|, |y|, |z| is small.
float menger_middle(vec3 p){
    vec3 a = abs(p);
    return clamp(a.z, min(a.x, a.y), max(a.x, a.y));
}

float mengerDistance(vec3 p, float size, int depth){
    float d = boxDistance(p, vec3(size));
    float h = size;
    for(int i = 0; i < depth; i++){
        vec3 q = opRep(p, vec3(2.0 * h));
        h /= 3.0;
        d = max(d, h - menger_middle(q));
    }
    return d;
}

float mengerBound(vec3 p, float size){
    return boxDistance(p, vec3(size));
}
