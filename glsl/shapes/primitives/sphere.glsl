//----------------------------------------------------------------------------
// sphere
//----------------------------------------------------------------------------


// p is in the sphere's own coordinates, with the origin at the centre
float sphereDistance(vec3 p, float radius){
    return length(p) - radius;
}


// Exact ray intersection, in world coordinates: the distance along ray to the
// sphere, or maxDist if it is not in front of the ray. ray.dir has unit length.
// A ray that starts inside gets the far root, which a ray passing through
// glass needs.
float sphereTrace(Ray ray, vec3 centre, float radius){
    vec3  oc = ray.pos - centre;
    float b  = dot(oc, ray.dir);
    float c  = dot(oc, oc) - radius*radius;
    float disc = b*b - c;
    if(disc < 0.){ return maxDist; }

    float s = sqrt(disc);
    float t = -b - s;
    if(t < 0.){ t = -b + s; }
    if(t < 0.){ return maxDist; }
    return min(t, maxDist);
}
