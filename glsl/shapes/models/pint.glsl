//----------------------------------------------------------------------------
// pint: a pint glass. An outer cone, with a slightly raised inner cone
// removed to leave the cavity.
//
// pintDistance is the glass. pintCavity is the inside, for a drink.
//----------------------------------------------------------------------------


//the inner cone, which is the surface of the cavity
float pint_inner(vec3 p, float height, float base, float flare, float thickness){
    vec3 pIn = p - vec3(0.0, 2.0*thickness + 0.4, 0.0);
    return coneDistance(pIn, height + 0.2, base - thickness, flare*(base - thickness));
}


// p is in the pint's own coordinates, with the origin at the centre. The
// glass: the outer cone with the inner cone removed.
float pintDistance(vec3 p, float height, float base, float flare, float thickness){
    float outerWall = coneDistance(p, height, base, flare*base) - 0.1;
    return smax(outerWall, -pint_inner(p, height, base, flare, thickness), 0.1);
}


// the cavity
float pintCavity(vec3 p, float height, float base, float flare, float thickness){
    return pint_inner(p, height, base, flare, thickness);
}


// a bounding cylinder over the cone
float pintBound(vec3 p, float height, float base, float flare){
    return cylinderSlab(p, max(base, flare*base) + 0.3, height + 1.0);
}


// the pint with a drink in it, up to the height `level`. Two regions from one
// call: the liquid is the cavity, cut off at the waterline.
void filledPintDistance(vec3 p, float height, float base, float flare, float thickness, float level,
                        out float glass, out float liquid){
    glass  = pintDistance(p, height, base, flare, thickness);
    liquid = max(pintCavity(p, height, base, flare, thickness), p.y - level);
}

float filledPintBound(vec3 p, float height, float base, float flare){
    return pintBound(p, height, base, flare);
}
