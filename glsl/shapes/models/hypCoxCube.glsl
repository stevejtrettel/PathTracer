//----------------------------------------------------------------------------
// hypCoxCube: a cube in H^3 with dihedral angle 2*pi/dihedral, in the ball
// (Poincaré) model.
//
// Built as models/hypDod.glsl is: in the ball model a hyperbolic plane is a
// Euclidean sphere that meets the unit sphere at right angles. So the solid
// is the unit ball with six such spheres removed, one for each face, along
// the coordinate axes.
//
// With theta2 = pi/dihedral, a face sphere is at distance d with radius r:
//     d = 1/sqrt(1 - 1/(2 sin^2(theta2))),    r = sqrt(d*d - 1)
//
// dihedral must be below 4. At 4 the square root is of 0 and d is infinite
// (the flat, Euclidean case); above 4 there is no such solid. Useful values
// are about 2 to 3.9. At dihedral = 2.5 this gives the face spheres of the
// right-angled dodecahedron in hypDod.glsl.
//
// `rCent` removes a sphere from the middle, leaving a shell. At rCent <= 0
// the solid is whole.
//----------------------------------------------------------------------------


// p is in the solid's own coordinates, with the origin at the centre of the ball
float hypCoxCubeDistance(vec3 p, float dihedral, float rCent){
    float theta2 = PI/dihedral;                          //half the dihedral angle
    float denom  = 2.*sin(theta2)*sin(theta2);
    float d      = 1./sqrt(1. - 1./denom);               //distance to a face sphere's centre
    float r      = sqrt(d*d - 1.);                       //and its radius

    float dist = length(p) - 1.0;                        //the unit ball

    //remove the six face spheres, at + and - each axis
    for(int i = 0; i < 3; i++){
        vec3 v = vec3(i == 0 ? 1.0 : 0.0, i == 1 ? 1.0 : 0.0, i == 2 ? 1.0 : 0.0);
        dist = max(dist, -(length(p - d*v) - r));
        dist = max(dist, -(length(p + d*v) - r));
    }

    //remove the middle, if asked
    if(rCent > 0.0){
        dist = max(dist, rCent - length(p));
    }
    return dist;
}


// the solid is the unit ball with parts removed, so the unit ball contains it
float hypCoxCubeBound(vec3 p, float dihedral, float rCent){
    return length(p) - 1.0;
}
