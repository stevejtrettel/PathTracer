// Reflect, repeat or rotate the sample point before evaluating the shape.
// A grid or radial fold tests only one copy. Near the seam its field must
// still give a safe step toward the next copy. Mirror symmetry across the
// seam is sufficient. Merely fitting in the cell is not (docs/geometry-audit.md).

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

// Fold the angle into the wedge about +x in the plane of rotation.
vec2 opRadial(vec2 p, float n){
    float radius = length(p);
    if(radius == 0.0) return p;
    float sector = 2.0*PI/n;
    float angle = mod(atan(p.y, p.x) + 0.5*sector, sector) - 0.5*sector;
    return radius*vec2(cos(angle), sin(angle));
}

vec3 opRadialX(vec3 p, float n){ p.yz = opRadial(p.yz, n); return p; }
vec3 opRadialY(vec3 p, float n){ p.xz = opRadial(p.xz, n); return p; }
vec3 opRadialZ(vec3 p, float n){ p.xy = opRadial(p.xy, n); return p; }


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
    p.xz = rot2(k*p.y)*p.xz;
    return p;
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
