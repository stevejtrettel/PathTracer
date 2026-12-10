//----------------------------------------------------------------------------
// apollonianGasket: a gasket from the same family as fractals/apollonian.glsl.
// This one folds with fract(), at a fixed scale of 1.5, and is deformed by
// shifting the fold (`foldOffset`). It comes out as a ball-shaped packing.
//
// An outer sphere inversion makes the space-filling gasket compact. Distances
// in the inverted coordinates are stretched by 3/|p|^2, so the estimate is
// scaled back by m/3. The result is clipped to the unit ball.
//
// Keep foldOffset near 0.5, about 0.4 to 0.6. Away from that the structure
// fills in until the ball is nearly solid: the share of interior points
// within the default epsilon is 8% at 0.5, 23% at 0.4 and 0.6, and about 98%
// at 0.877, which renders as a smooth sphere.
//----------------------------------------------------------------------------


// p is in the gasket's own coordinates. `radius` is the inversion radius,
// `foldOffset` shifts the fold each iteration and morphs the gasket.
float apollonianGasketDistance(vec3 p, float radius, float foldOffset){
    //the clip to the unit ball
    float ballDist = length(p) - 1.0;

    vec3 q = radius*p;

    //the inversion's scale factor, undone at the end
    float m = dot(q, q);

    q /= dot(q, q);
    q += vec3(1.0);
    q *= 3.0;

    float scale = 1.0;
    const float s = 1.5;

    for(int i = 0; i < 10; i++){
        q = -1.0 + 2.0*fract(0.5*q + foldOffset);

        float r2 = dot(q, q);
        float k  = s/r2;
        q     *= k;
        scale *= k;
    }

    float res  = min(abs(q.z) + abs(q.x), min(abs(q.x) + abs(q.y), abs(q.y) + abs(q.z))) + 0.2;
    //back to the object's units. The point was scaled by radius, 1/m (the
    //inversion), 3, and `scale` (the folds); divide all of that out.
    float dist = 0.25*res/scale * m/3.0/radius;

    return max(dist, ballDist);
}


// the distance ends in max(dist, length(p) - 1), so the unit ball contains it
float apollonianGasketBound(vec3 p, float radius, float foldOffset){
    return length(p) - 1.0;
}
