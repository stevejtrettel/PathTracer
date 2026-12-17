// A ray is a point and a unit direction.

struct Ray{
    vec3 pos;   // point in space
    vec3 dir;   // unit direction
};

// Advance along the ray by distance t.
void flow(inout Ray ray, float t){
    ray.pos += t*ray.dir;
}
