//-------------------------------------------------
// THE RAY STRUCT
// a point and a unit direction, moved forward by flow()
//-------------------------------------------------

struct Ray{
    vec3 pos;   //point in space
    vec3 dir;   //unit direction
};


//advance along the ray by distance t
void flow(inout Ray ray, float t){
    ray.pos += t*ray.dir;
}
