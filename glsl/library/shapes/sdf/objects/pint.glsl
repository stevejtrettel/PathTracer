// A pint glass is a flared cone with a narrower cone lifted out of it.
// The inner cone also gives the sides and bottom of the drink.
float pint_cavity(vec3 p, float height, float base, float flare, float thickness){
    p.y -= 2.0*thickness + 0.4;
    float inner = base - thickness;
    return coneDistance(p, height + 0.2, inner, flare*inner);
}

float pint_wall(vec3 p, float height, float base, float flare, float cavity){
    float outside = coneDistance(p, height, base, flare*base) - 0.1;
    return smax(outside, -cavity, 0.1);
}

float pintDistance(vec3 p, float height, float base, float flare, float thickness){
    float cavity = pint_cavity(p, height, base, flare, thickness);
    return pint_wall(p, height, base, flare, cavity);
}

void filledPintDistance(vec3 p, float height, float base, float flare, float thickness, float level,
                        out float glass, out float liquid){
    float cavity = pint_cavity(p, height, base, flare, thickness);
    glass = pint_wall(p, height, base, flare, cavity);
    liquid = max(cavity, p.y - level);
}

// The outer cone expands by 0.1 before we cut the cavity.
float pintBound(vec3 p, float height, float base, float flare){
    return cylinderSlab(p, max(base, flare*base) + 0.1, height + 0.1);
}

float filledPintBound(vec3 p, float height, float base, float flare, float level){
    return pintBound(p, max(height, level), base, flare);
}
