//----------------------------------------------------------------------------
// ops: fold. Operators that act on the point, before the shape sees it.
//
// Call one on p, then evaluate the shape at the result. A fold is an isometry
// onto one cell or wedge, so the result is still a distance, on one condition:
// the shape must stay inside its cell or wedge. If it crosses the seam, the
// distance is overestimated there and the march can step through the surface.
//
// The lifts from 2D to 3D (revolution, twist) are here too.
//----------------------------------------------------------------------------


//--- mirror: fold across the coordinate planes ------------------------------

vec3 opSymX(vec3 p){ p.x = abs(p.x); return p; }
vec3 opSymY(vec3 p){ p.y = abs(p.y); return p; }
vec3 opSymZ(vec3 p){ p.z = abs(p.z); return p; }
vec3 opSymXY(vec3 p){ p.xy = abs(p.xy); return p; }
vec3 opSymXZ(vec3 p){ p.xz = abs(p.xz); return p; }
vec3 opSymYZ(vec3 p){ p.yz = abs(p.yz); return p; }
vec3 opSymXYZ(vec3 p){ return abs(p); }


//--- repeat -----------------------------------------------------------------

//endless repetition on a grid of spacing s, one copy per cell
vec3 opRep(vec3 p, vec3 s){ return p - s*round(p/s); }

//limited repetition: a grid of 2*lim+1 copies each way, spacing s, centred at the origin
vec3 opRepLim(vec3 p, float s, vec3 lim){ return p - s*clamp(round(p/s), -lim, lim); }


//--- stretch ----------------------------------------------------------------

//elongate: pull a shape apart by h along each axis (exact for convex shapes)
vec3 opElongate(vec3 p, vec3 h){ return p - clamp(p, -h, h); }


//--- radial: n-fold rotational symmetry about an axis ------------------------

vec3 opRadialY(vec3 p, float n){
    float r = length(p.xz);
    if(r < 1.0e-6){ return p; }              //on the axis atan is undefined
    float seg = 6.2831853/n;
    float a   = mod(atan(p.z, p.x) + 0.5*seg, seg) - 0.5*seg;
    return vec3(r*cos(a), p.y, r*sin(a));
}
vec3 opRadialX(vec3 p, float n){
    float r = length(p.yz);
    if(r < 1.0e-6){ return p; }
    float seg = 6.2831853/n;
    float a   = mod(atan(p.z, p.y) + 0.5*seg, seg) - 0.5*seg;
    return vec3(p.x, r*cos(a), r*sin(a));
}
vec3 opRadialZ(vec3 p, float n){
    float r = length(p.xy);
    if(r < 1.0e-6){ return p; }
    float seg = 6.2831853/n;
    float a   = mod(atan(p.y, p.x) + 0.5*seg, seg) - 0.5*seg;
    return vec3(r*cos(a), r*sin(a), p.z);
}


//--- 2D -> 3D ---------------------------------------------------------------

//revolution: the (radius, height) point to give a 2D distance function, to
//spin it about the y axis at offset w
vec2 opRevolution(vec3 p, float w){
    return vec2(length(p.xz) - w, p.y);
}

//twist about the y axis, k radians per unit of height. This does not keep
//distances: a point at radius r moves up to sqrt(1 + k²r²) times as fast. So
//divide the twisted shape's distance by that, at its largest r.
vec3 opTwist(vec3 p, float k){
    float c = cos(k*p.y);
    float s = sin(k*p.y);
    vec2  r = mat2(c, -s, s, c)*p.xz;
    return vec3(r.x, p.y, r.y);
}

// A bend is a revolution clipped to a sector centred on +x. Fold z
// so we only need the nearer end plane, even for angles over 180 degrees.
float opBend(float revolved, vec3 p, float angle){
    if(angle >= 2.0*PI) return revolved;
    float a = 0.5*angle;
    float end = abs(p.z)*cos(a) - p.x*sin(a);
    return max(revolved, end);
}

// The angle changes by k radians per unit of z. To compare p with a
// point dz away, rotate p into that slice. This costs at most r*|k*dz|
// in addition to the xy shift. Cauchy-Schwarz gives the divisor below.
float opTwistedExtrusion(float profile, vec3 p, float k, float halfDepth){
    float stretch = sqrt(1.0 + k*k*dot(p.xy, p.xy));
    return max(profile/stretch, abs(p.z) - halfDepth);
}
