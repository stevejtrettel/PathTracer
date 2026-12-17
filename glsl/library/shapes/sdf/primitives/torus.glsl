// A circular cross-section swept around the z axis. The ring lies
// in the xy plane, so exchange y and z before revolving about y.
float torusDistance(vec3 p, float ringRadius, float tubeRadius){
    return sdCircle2D(opRevolution(p.xzy, ringRadius), tubeRadius);
}
