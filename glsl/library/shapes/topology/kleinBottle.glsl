//----------------------------------------------------------------------------
// kleinBottle: a Klein bottle as a surface with a wall of `thickness`, at
// scale `size`. After shadertoy 4ltSW8.
//
// Four pieces, joined: a side handle (a stretched cylinder), a lower base
// (half a torus, the open mouth), a mid base (a stretched torus), and an
// upper handle (half a torus, cut off at a fixed height). Each is hollowed
// with abs(...) - thickness.
//
// `y`, a squared sine of the height, tapers the handle and the mid base
// together so that they meet.
//----------------------------------------------------------------------------


//the bottle at unit scale. `thickness` is half the wall's width.
float kleinBottle_sd(vec3 p, float thickness){
    float d = maxDist;

    p.y += 0.5;
    p.xy *= rot2(PI/2.);

    vec3  q = p + vec3(1. - cos((1. - p.y)/3.*PI), 0, 0);
    float s = sin((1. - p.y)/3.*PI/2.);
    float y = s*s;                                  //not pow(s, 2.), which is undefined for s < 0

    //the side handle: a stretched cylinder, hollowed
    float sideHandle = max(max(abs(length(q.xz) - 0.5 + 0.25*y) - thickness, q.y - 1.0), -q.y - 2.0);
    //the handle's centre and radius both move with height, so this term
    //changes up to 1.545 times as fast as distance (measured). The 0.8 here,
    //with the 0.8 at the end, brings it just under 1. The surface is the same.
    d = min(d, 0.8*sideHandle);

    //the lower base: half a torus, the open mouth
    q = p - vec3(0, 1, 0);
    float lowerBase = max(abs(length(vec2(length(q.xz) - 1.0, q.y)) - 0.5) - thickness, -q.y);
    d = min(d, lowerBase);

    //the mid base: a stretched torus
    q = p;
    float midBase = max(max(abs(length(q.xz) - 1.5 + 1.25*y), q.y - 1.0), -q.y - 2.0) - thickness;
    d = min(d, midBase);

    //the upper handle: half a torus, cut off at a fixed height
    q = p + vec3(1, 2, 0);
    float upperHandle = abs(length(vec2(length(q.xy) - 1.0, q.z)) - 0.25) - thickness;
    upperHandle = max(upperHandle, q.y);
    d = min(d, upperHandle);

    return 0.8*d;
}


// p is in the bottle's own coordinates. The permutation of the axes is how
// the bottle is oriented. `thickness` is a fraction of the unit bottle, so it
// scales with size; 0.05 is a good wall.
float kleinBottleDistance(vec3 p, float size, float thickness){
    vec3 q = vec3(-p.y, p.z, p.x)/size;
    return size*kleinBottle_sd(q, thickness);
}


// bounding sphere: at unit scale the bottle is within radius 5.9
float kleinBottleBound(vec3 p, float size){
    return length(p) - 5.9*size;
}
