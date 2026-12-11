//----------------------------------------------------------------------------
// mobiusBand: a perforated Möbius strip with a separate raised border rail.
//
// Two regions from one call: `band` is the twisted strip (with square windows
// bored through it) and `border` is the outer rim running along its edge.
// Setting `offset = 1` rotates the cross-section 90° and shifts the windows
// by half a cell so two strips interlock cleanly.
//----------------------------------------------------------------------------


float mobiusBand_box2(vec2 p, vec2 b, float r){
    vec2 d = abs(p) - b + r;
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - r;
}


void mobiusBandDistance(vec3 p, float radius, float width, float thickness, float twists, int offset,
                        out float band, out float border){
    //evaluated at 0.5*p so the major radius is 2*radius and the step is halved
    //for the twisted metric
    vec3  rP  = 0.5*p;
    vec2  dim = vec2(width, thickness);
    bool  off = (offset != 0);

    //disc coordinates around the major circle
    vec2 tc = vec2(length(rP.xz) - radius, rP.y);

    //periodic angular cells for the square cutouts
    const float aN = 25.0;
    vec3 q2 = rP;
    if(off){ q2.xz *= rot2(PI/aN); }
    float a  = mod(atan(q2.z, q2.x), 2.0*PI);
    float na = (floor(a*aN/(2.0*PI)) + 0.5)/aN;

    q2.xz *= rot2(-na*2.0*PI);
    q2.x  -= radius;
    q2.xy *= rot2(a*twists*0.5);

    vec2  holeInput = off ? q2.yz : q2.xz;
    float hole      = mobiusBand_box2(holeInput, vec2(radius*2.0*PI/aN*0.5*0.65), 0.05);

    //the central strip, slightly tapered toward the middle, with windows bored out
    tc *= rot2(a*twists*0.5);
    float taperInput = off ? tc.y : tc.x;
    float taper      = smoothstep(0.0, 1.0, abs(taperInput)/dim.x)*0.5 + 0.5;
    vec2  torInput   = off ? dim.yx : dim;
    float tor        = mobiusBand_box2(tc, torInput*vec2(1.0, taper), 0.01);
    tor = smax(tor, -hole, 0.01);

    //the outer rim running along the strip's edge
    if(off){ tc.y = abs(tc.y) - dim.x - dim.y; }
    else   { tc.x = abs(tc.x) - dim.x - dim.y; }
    vec2  bandsInput = off ? vec2(1.5, 1.0) : vec2(1.0, 1.5);
    float rim        = mobiusBand_box2(tc, bandsInput*dim.y, 0.01);

    band   = tor;
    border = rim;
}


float mobiusBandBound(vec3 p, float radius, float width, float thickness){
    float R = 2.0*(radius + width + 2.0*thickness) + 0.5;
    return length(p) - R;
}
