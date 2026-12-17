// On S³ the two factors give the equatorial circle and the trefoil.
// |z² + w³| <= 1 and ||D(z² + w³)|| <= 3 throughout the unit ball.
// The product rule therefore gives ||DF|| <= 4 for F = z(z² + w³).
vec2 exceptionalValue(vec3 p){
    vec2 z = invStereo(p).wz;
    return cMul(z, milnor_value(p, 2, 3));
}
