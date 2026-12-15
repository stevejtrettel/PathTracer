//----------------------------------------------------------------------------
// cocktailGlass
//----------------------------------------------------------------------------


// The wall of the bowl, with the cavity removed and the underside scooped out
// by a ball. `cavity` returns the distance to the enclosed volume, so the
// liquid can be built from the same evaluation.
//
// p is in the glass's own coordinates, with the origin at the centre of the bowl.
float cocktailGlass_wall(vec3 p, float radius, float height,
                         float thickness, float base, out float cavity){

    float outside = cylinderDistance(p, radius, height + 0.1, 0.1);

    vec3  q      = p - vec3(0., 2.*base, 0.);
    float inside = cylinderDistance(q, radius - thickness, height + 0.05, 0.05);

    float dist = max(outside, -inside);

    q = p + vec3(0., height - 1.75*base/2.5, 0.);
    float ball = length(q) - 2.*base/2.5;

    cavity = inside;
    return smax(dist, -ball, 0.2);
}


// the glass alone
float cocktailGlassDistance(vec3 p, float radius, float height, float thickness, float base){
    float cavity;
    return cocktailGlass_wall(p, radius, height, thickness, base, cavity);
}


// the glass with a drink in it, up to the height `level`. Two regions from
// one evaluation: the liquid is the cavity, cut off at the waterline.
void filledCocktailGlassDistance(vec3 p, float radius, float height, float thickness, float base, float level,
                                 out float glass, out float liquid){
    float cavity;
    glass  = cocktailGlass_wall(p, radius, height, thickness, base, cavity);
    liquid = max(cavity, p.y - level);
}


// a bounding cylinder about the y axis, over the bowl and the ball below it
float cocktailGlassBound(vec3 p, float radius, float height, float base){
    return cylinderSlab(p, radius + 0.3, height + 2.*base + 1.);
}

float filledCocktailGlassBound(vec3 p, float radius, float height, float base){
    return cocktailGlassBound(p, radius, height, base);
}
