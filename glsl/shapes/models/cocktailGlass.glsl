//----------------------------------------------------------------------------
// cocktailGlass
//----------------------------------------------------------------------------


// The wall of the bowl, with the cavity removed and the underside scooped out
// by a ball. `cavity` returns the distance to the enclosed volume, so the
// liquid can be built from the same evaluation.
//
// p is in the glass's own coordinates, with the origin at the centre of the bowl.
//@shape cocktailGlass -> wall, cavity
float cocktailGlassDistance(vec3 p, float radius, float height,
                            float thickness, float base, out float cavity){

    float outside = cylinderDistance(p, radius, height, 0.1);

    vec3  q      = p - vec3(0., 2.*base, 0.);
    float inside = cylinderDistance(q, radius - thickness, height, 0.05);

    float dist = max(outside, -inside);

    q = p + vec3(0., height - 1.75*base/2.5, 0.);
    float ball = length(q) - 2.*base/2.5;

    cavity = inside;
    return smax(dist, -ball, 0.2);
}


// a bounding cylinder about the y axis, over the bowl and the ball below it
float cocktailGlassBound(vec3 p, float radius, float height, float base){
    return cylinderSlab(p, radius + 0.3, height + 2.*base + 1.);
}
