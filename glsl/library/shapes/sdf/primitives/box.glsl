// Signed distances to the nearest faces along x, y and z. Outside,
// combine the positive components. Inside, take the nearest face.
float boxFromFaces(vec3 d){
    float outside = length(max(d, 0.0));
    float inside = min(max(d.x, max(d.y, d.z)), 0.0);
    return outside + inside;
}

float boxDistance(vec3 p, vec3 halfSize){
    return boxFromFaces(abs(p) - halfSize);
}
