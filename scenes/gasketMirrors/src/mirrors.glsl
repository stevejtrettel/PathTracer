// For the nearest coordinate plane, h is the height above it and
// radial is the distance to its axis. The cross section is a point.
float mirrorCircle(vec3 p, float h, float height, float radius){
    float radial = sqrt(max(0.0, dot(p, p) - h*h));
    return length(vec2(radial - radius, h - height));
}

// Three great circles of one sphere, in the coordinate planes.
float meridians(vec3 p, float radius){
    vec3 a = abs(p);
    return mirrorCircle(p, min(a.x, min(a.y, a.z)), 0.0, radius);
}

float neighboursDistance(vec3 p, float radius){
    p = abs(p);
    float x = meridians(p - vec3(2, 0, 0), radius);
    float y = meridians(p - vec3(0, 2, 0), radius);
    float z = meridians(p - vec3(0, 0, 2), radius);
    return min(x, min(y, z)) - 0.012;
}

// Each edge is a segment parallel to a coordinate axis.
float cellDistance(vec3 p){
    vec3 d = abs(p) - 1.0;
    float x = length(vec3(d.yz, max(d.x, 0.0)));
    float y = length(vec3(d.zx, max(d.y, 0.0)));
    float z = length(vec3(d.xy, max(d.z, 0.0)));
    return min(x, min(y, z)) - 0.018;
}

// Intersections of the central mirror with the six cube faces.
float seamsDistance(vec3 p, float radius){
    vec3 a = abs(p);
    float h = max(a.x, max(a.y, a.z));
    return mirrorCircle(p, h, 1.0, sqrt(radius*radius - 1.0)) - 0.032;
}
