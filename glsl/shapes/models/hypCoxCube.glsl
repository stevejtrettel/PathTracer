//----------------------------------------------------------------------------
// hypCoxCube: six face spheres orthogonal to the Poincaré ball.
// Their centres are on the coordinate axes, at distance d from the origin.
// Orthogonality gives d² = 1 + r² for their common radius r.
//
// The legacy parameter n = dihedral sets the EXTERIOR angle 2*pi/n.
// Adjacent centres are sqrt(2)*d apart, so the dot product of the two
// unit sphere normals on their common edge is 1 - d²/r² = -1/r².
// The interior angle is therefore pi - 2*pi/n.
//
// For 3 < n < 4 the cube is compact. At n = 3 its vertices are ideal.
// Below 3 the corners extend beyond the ball. At 2 adjacent mirrors are
// tangent at infinity. As n approaches 4 the cube shrinks to the origin.
//
// `rCent` removes a sphere from the middle, leaving a shell. At rCent <= 0
// the solid is whole.
//----------------------------------------------------------------------------


// sinh(inradius) = 1/r = sqrt(-cos(2*pi/n)). Reflect into the
// positive octant and use the largest coordinate for the nearest face.
float hypCoxCubeDistance(vec3 p, float dihedral, float rCent){
    float h = sqrt(max(0.0, -cos(2.0*PI/dihedral)));
    vec4 face = vec4(sqrt(1.0 + h*h), 0, 0, h);
    p = abs(p);
    if(p.y > p.x) p.xy = p.yx;
    if(p.z > p.x) p.xz = p.zx;
    float dist = max(length(p) - 1.0, hypPlaneGap(p, face));
    if(rCent > 0.0) dist = max(dist, rCent - length(p));
    return dist;
}

float hypCoxCubeBound(vec3 p, float dihedral, float rCent){
    return length(p) - 1.0;
}
