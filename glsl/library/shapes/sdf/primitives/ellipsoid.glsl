// An ellipsoid is a unit ball stretched by its three positive semi-axes.
// The shortest axis converts a step in the ball to a safe world-space step.
float ellipsoidDistance(vec3 p, vec3 radii){
    float scale = min(radii.x, min(radii.y, radii.z));
    return (length(p/radii) - 1.0)*scale;
}

// The bounding sphere, with the largest semi-axis as its radius.
float ellipsoidBound(vec3 p, vec3 radii){
    return length(p) - max(radii.x, max(radii.y, radii.z));
}
