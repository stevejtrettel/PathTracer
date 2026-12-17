// Regular {p,q,r} honeycombs of H³. The four mirrors of one chamber
// are opposite the vertex, edge midpoint, face center and cell center.
// Consecutive mirrors meet at pi/p, pi/q, pi/r. All other pairs are
// perpendicular. Work in the hyperboloid model during reflections.

struct CoxeterMirrors {
    vec4 slant;   // mirror 1, opposite the edge midpoint (the origin)
    vec2 side;    // yz normal of mirror 2
};

// Mirrors 0 and 3 are x=0 and y=0. The dot product with a mirror
// normal uses the Lorentz sign on the last coordinate.
CoxeterMirrors coxeterMirrors(vec3 symbol){
    vec3 c = cos(PI/symbol);
    float s = sin(PI/symbol.z);
    vec3 n = vec3(-c.x, 0, -c.y/s);
    return CoxeterMirrors(vec4(n, sqrt(dot(n,n) - 1.0)), vec2(-c.z, s));
}

// The columns of 'back' undo the reflections. We only need them
// when placing an object, so the skeleton can discard this calculation.
// Interior points have Lorentz square -1. Ideal points are light rays,
// so we can rescale them after a reflection to keep w equal to one.
vec4 coxeterFold(vec4 x, CoxeterMirrors m, bool ideal, out mat4 back, out float parity){
    parity = 0.0;
    back = mat4(1.0);
    for(int i = 0; i < 192; i++){
        if(x.x > 0.0){ x.x = -x.x; back[0] = -back[0]; parity = 1.0 - parity; }
        if(x.y > 0.0){ x.y = -x.y; back[1] = -back[1]; parity = 1.0 - parity; }
        float a = dot(x.yz, m.side);
        float b = dot(x.xyz, m.slant.xyz) - x.w*m.slant.w;
        if(max(a,b) <= 0.000001) return x;
        parity = 1.0 - parity;
        vec4 n = a > b ? vec4(0, m.side, 0) : m.slant;
        x -= 2.0*max(a,b)*n;
        // Restore the unit hyperboloid after a boost. This avoids loss of
        // precision in the difference of squares near the ideal boundary.
        if(b >= a){
            if(ideal) x = vec4(normalize(x.xyz), 1.0);
            else x.w = sqrt(1.0 + dot(x.xyz,x.xyz));
        }

        // Reflection is its own inverse. Compose on the right.
        vec4 v = 2.0*(back*n);
        back[0] -= n.x*v;
        back[1] -= n.y*v;
        back[2] -= n.z*v;
        back[3] += n.w*v;
    }
    parity = -1.0;  // unresolved at the iteration limit
    return x;
}

// In {4,4,r} the first three mirrors form a square grid in half-space.
// A pair of parallel reflections translates by two squares. Reduce long
// sightlines to one period before folding to keep the coordinates small.
vec3 coxeterPeriod(vec3 p, vec3 symbol, int model, CoxeterMirrors m){
    if(model == 1 && symbol.x == 4.0 && symbol.y == 4.0){
        float side = -m.slant.w/m.slant.x;
        p.xy = mod(p.xy + side, 2.0*side) - side;
    }
    return p;
}

// Lift half-space coordinates and rotate into the chamber frame.
// Homogeneous coordinates also work at z = 0, the ideal boundary.
vec4 coxeterHalfSpaceRay(vec3 p, CoxeterMirrors m){
    float pp = dot(p,p);
    vec4 x = vec4(2.0*p.xy, pp - 1.0, pp + 1.0);
    x.yz = mat2(m.side, vec2(-m.side.y, m.side.x))*x.yz;
    return x;
}

// Model 0 is the unit ball. Model 1 is the upper half-space z > 0.
// Center a finite cell in the ball. In half-space point the cell-center
// ray upwards, towards infinity for a Euclidean cell.
vec4 coxeterPoint(vec3 p, int model, CoxeterMirrors m, vec3 center){
    if(model == 0) return hypLift(hypTranslate(p, center));
    return coxeterHalfSpaceRay(p, m)/(2.0*p.z);
}

// Fold once, then draw in a single chamber. Use x.xyz/x.w for Klein
// coordinates (straight edges), x.xyz/(1+x.w) for the Poincaré ball.
vec4 coxeterChamber(vec3 p, vec3 symbol, int model, vec3 center){
    CoxeterMirrors m = coxeterMirrors(symbol);
    p = coxeterPeriod(p, symbol, model, m);
    mat4 back;
    float parity;
    vec4 x = coxeterPoint(p, model, m, center);
    return coxeterFold(x, m, false, back, parity);
}

// Slice the Klein tetrahedron at a fraction t of the way from the
// edge midpoint to the face center. Each slice is a rectangle bounded
// by the four mirrors. For ideal or outer corners stay inside |k| < 1.
vec3 coxeterSeed(CoxeterMirrors m, vec3 uvw){
    float z = uvw.z*m.slant.w/m.slant.z;
    float x = (m.slant.w - m.slant.z*z)/m.slant.x;
    float y = -m.side.y*z/m.side.x;
    return vec3(uvw.x*x, uvw.y*y, z);
}

// In {4,4,r} three mirrors bound half a unit square. The fourth
// cuts the floor in a circle about (0,1). A circle inversion can
// land thousands of squares away, so fold the whole grid at once.
// This works both above the floor and on it (z = 0).
bool coxeterSquareFold(inout vec3 p, float radius, out float parity){
    parity = 0.0;
    for(int i = 0; i < 146; i++){
        vec2 t = mod(p.xy, 2.0);
        if((t.x > 1.0) != (t.y > 1.0)) parity = 1.0 - parity;
        p.xy = min(t, 2.0 - t);
        if(p.x + p.y > 1.0){
            p.xy = 1.0 - p.yx;
            parity = 1.0 - parity;
        }

        vec3 q = p - vec3(0,1,0);
        if(length(q) >= radius - 1e-7) return true;
        p = vec3(0,1,0) + q*(radius*radius/max(dot(q,q), 1e-20));
        parity = 1.0 - parity;
    }
    return false;
}

// Inward mirror products in diagram order. For a finite point these
// are sinh of distances to the four sides of the chamber.
vec4 coxeterSides(vec4 x, CoxeterMirrors m){
    float slant = m.slant.w*x.w - dot(x.xyz,m.slant.xyz);
    return vec4(-x.x, slant, -dot(x.yz,m.side), -x.y);
}

// A hyperideal vertex or cell center v cuts out a disk on the boundary.
// Its polar plane is a copy of H². Normalize the light ray X so <X,v>=1
// for unit v. Then X-v lies on that plane and has the same products
// with the three mirrors through v. These are sinh of signed distances.
// Return parity followed by distances to the mirrors in diagram order.
// The first and last sides outline mutually dual polygon tilings.
vec4 coxeterDisk(vec2 p, vec3 symbol, out bool atVertex){
    atVertex = false;
    CoxeterMirrors m = coxeterMirrors(symbol);
    vec3 u = coxeterPeriod(vec3(p,0),symbol,1,m);
    vec4 x = coxeterHalfSpaceRay(u, m);
    mat4 back;
    float parity;
    x = coxeterFold(x/x.w, m, true, back, parity);
    if(parity < 0.0) return vec4(-1);

    // In Klein coordinates the two possible disk poles have w = 1.
    vec3 vertex = coxeterSeed(m, vec3(1,0,0));
    vec3 cell = coxeterSeed(m, vec3(0,1,1));
    atVertex = dot(x.xyz,vertex) > dot(x.xyz,cell);
    vec3 v = atVertex ? vertex : cell;
    if(dot(v,v) <= 1.0) return vec4(-1);
    float scale = hypPolarProduct(x,v);
    if(scale <= 0.0) return vec4(-1);

    vec4 sides = coxeterSides(x,m);
    vec3 triangle = atVertex ? sides.yzw : sides.xyz;
    return vec4(parity, asinh(triangle/scale));
}
