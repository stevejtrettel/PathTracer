// Regular {p,q,r} honeycombs of H³. The four mirrors of one chamber
// are opposite the vertex, edge midpoint, face centre and cell centre.
// Consecutive mirrors meet at pi/p, pi/q, pi/r. All other pairs are
// perpendicular. Work in the hyperboloid model during reflections.

const int HONEY_FACE = 0;
const int HONEY_EDGE = 1;
const int HONEY_VERTEX = 2;
const int HONEY_CELL = 3;

struct HoneyMirrors {
    vec4 slant;   // mirror 1, opposite the edge midpoint (the origin)
    vec2 side;    // yz normal of mirror 2
};

// Mirrors 0 and 3 are x=0 and y=0. The dot product with a mirror
// normal uses the Lorentz sign on the last coordinate.
HoneyMirrors honeyMirrors(vec3 symbol){
    vec3 c = cos(PI/symbol);
    float s = sin(PI/symbol.z);
    vec3 n = vec3(-c.x, 0, -c.y/s);
    return HoneyMirrors(vec4(n, sqrt(dot(n,n) - 1.0)), vec2(-c.z, s));
}

// The columns of 'back' undo the reflections. We only need them
// when placing an object, so the skeleton can discard this calculation.
// Interior points have Lorentz square -1. Ideal points are light rays,
// so we can rescale them after a reflection to keep w equal to one.
vec4 honeyFold(vec4 x, HoneyMirrors m, bool ideal, out mat4 back, out float parity){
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
vec3 honeyPeriod(vec3 p, vec3 symbol, int model, HoneyMirrors m){
    if(model == 1 && symbol.x == 4.0 && symbol.y == 4.0){
        float side = -m.slant.w/m.slant.x;
        p.xy = mod(p.xy + side, 2.0*side) - side;
    }
    return p;
}

vec4 honeyLift(vec3 p){
    return vec4(2.0*p, 1.0 + dot(p,p))/(1.0 - dot(p,p));
}

// Invert in the unit hemisphere, translate along the floor, invert
// again. Cancelling denominators keeps the origin fixed even at p=0.
// Measure the final ray step at the ORIGINAL height in half-space.
vec3 coxeterBend(vec3 p, vec2 a){
    float pp = dot(p,p);
    float denominator = 1.0 - 2.0*dot(p.xy,a) + pp*dot(a,a);
    return (p - pp*vec3(a,0))/max(denominator, 1e-12);
}

// Homogeneous coordinates also work at z = 0, the ideal boundary.
vec4 honeyHalfSpaceRay(vec3 p, HoneyMirrors m){
    float pp = dot(p,p);
    vec4 x = vec4(2.0*p.xy, pp - 1.0, pp + 1.0);
    x.yz = mat2(m.side, vec2(-m.side.y, m.side.x))*x.yz;
    return x;
}

// Model 0 is the unit ball. Model 1 is the upper half-space z > 0.
// Centre a finite cell in the ball. In half-space point the cell-centre
// ray upwards, towards infinity for a Euclidean cell.
vec4 honeyPoint(vec3 p, int model, HoneyMirrors m, vec3 center){
    if(model == 0) return honeyLift(hypTranslate(p, center));
    return honeyHalfSpaceRay(p, m)/(2.0*p.z);
}

float honeyCut(vec3 p, int model, float cut){
    return model == 0 ? length(p) - cut : cut - p.z;
}

float honeyStep(vec3 p, int model, float d){
    if(model == 0) return hypToEuclidean(p, d);
    // The nearest point of a hyperbolic sphere lies directly below p.
    return sign(d)*p.z*(1.0 - exp(-abs(d)));
}

// Fold once, then draw in a single chamber. Use x.xyz/x.w for Klein
// coordinates (straight edges), x.xyz/(1+x.w) for the Poincaré ball.
vec4 coxeterChamber(vec3 p, vec3 symbol, int model, vec3 center){
    HoneyMirrors m = honeyMirrors(symbol);
    p = honeyPeriod(p, symbol, model, m);
    mat4 back;
    float parity;
    return honeyFold(honeyPoint(p, model, m, center), m, false, back, parity);
}

// Slice the Klein tetrahedron at a fraction t of the way from the
// edge midpoint to the face centre. Each slice is a rectangle bounded
// by the four mirrors. For ideal or outer corners stay inside |k| < 1.
vec3 coxeterSeed(HoneyMirrors m, vec3 uvw){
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

// Measure the gold line in the folded square.
vec3 honeySquareInlay(vec2 point, float r){
    float radius = 1.0/cos(PI/r);
    float parity;
    vec3 p = vec3(point,0);
    if(!coxeterSquareFold(p, radius, parity)) return vec3(-1);
    float diagonal = (1.0 - p.x - p.y)/sqrt(2.0);
    float circle = abs(length(p.xy - vec2(0,1)) - radius);
    float edge = min(min(p.x,p.y), min(diagonal, circle));
    return vec3(parity, edge, diagonal);
}

// A hyperideal vertex or cell centre v cuts out a disk on the boundary.
// Its polar plane is a copy of H². Normalize the light ray X so <X,v>=1
// for unit v. Then X-v lies on that plane and has the same products
// with the three mirrors through v. These are sinh of signed distances.
// Return parity followed by distances to the mirrors in diagram order.
// The first and last sides outline mutually dual polygon tilings.
vec4 coxeterDisk(vec2 p, vec3 symbol, out bool atVertex){
    atVertex = false;
    HoneyMirrors m = honeyMirrors(symbol);
    vec3 u = honeyPeriod(vec3(p,0),symbol,1,m);
    vec4 x = honeyHalfSpaceRay(u, m);
    mat4 back;
    float parity;
    x = honeyFold(x/x.w, m, true, back, parity);
    if(parity < 0.0) return vec4(-1);

    // In Klein coordinates the two possible disk poles have w = 1.
    vec3 vertex = coxeterSeed(m, vec3(1,0,0));
    vec3 cell = coxeterSeed(m, vec3(0,1,1));
    atVertex = dot(x.xyz,vertex) > dot(x.xyz,cell);
    vec3 v = atVertex ? vertex : cell;
    float scale = dot(x.xyz,v) - x.w;
    if(scale <= 0.0 || dot(v,v) <= 1.0) return vec4(-1);

    vec4 sides = vec4(-x.x, m.slant.w - dot(x.xyz,m.slant.xyz), -dot(x.yz,m.side), -x.y);
    vec3 triangle = atVertex ? sides.yzw : sides.xyz;
    return vec4(parity,asinh(triangle*sqrt(dot(v,v)-1.0)/scale));
}

vec3 coxeterBoundary(vec2 p, vec3 symbol, vec2 bend, bool squareInlay){
    vec2 u = coxeterBend(vec3(p,0), bend).xy;
    if(squareInlay){
        HoneyMirrors m = honeyMirrors(symbol);
        float side = -m.slant.w/m.slant.x;
        return honeySquareInlay(-u/side, symbol.z);
    }
    bool atVertex;
    vec4 tile = coxeterDisk(u,symbol,atVertex);
    float edge = min(tile.y,min(tile.z,tile.w));
    return vec3(tile.x,edge,tile.y);
}

// The nearest face is y=0. The edge is the x axis. Vertex and cell
// centres are the chamber corners supplied by the scene builder.
vec4 honeyParts(vec3 p, vec3 symbol, int model, vec3 center, vec3 vertex, vec4 widths){
    vec4 x = coxeterChamber(p, symbol, model, center);
    vec3 q = x.xyz/(1.0 + x.w);
    vec4 d = vec4(1e6);
    if(widths.x > 0.0) d.x = asinh(abs(x.y)) - widths.x;
    if(widths.y > 0.0) d.y = asinh(length(x.yz)) - widths.y;
    if(widths.z > 0.0) d.z = hypDistance(q, vertex) - widths.z;
    if(widths.w > 0.0) d.w = hypDistance(q, center) - widths.w;
    return d;
}

float coxeterDistance(vec3 p, vec3 symbol, int model, float cut, vec3 center, vec3 vertex, vec4 widths){
    float clip = honeyCut(p, model, cut);
    if(clip > 0.5*(model == 0 ? 1.0 - cut : cut)) return clip;
    vec4 d = honeyParts(p, symbol, model, center, vertex, widths);
    float nearest = min(min(d.x,d.y), min(d.z,d.w));
    return max(clip, honeyStep(p, model, nearest));
}

int coxeterPartData(vec3 q, vec3 symbol, int model, vec3 center, vec3 vertex, vec4 widths){
    vec4 d = honeyParts(q, symbol, model, center, vertex, widths);
    if(d.w <= min(d.x, min(d.y,d.z))) return HONEY_CELL;
    if(d.z <= min(d.x,d.y)) return HONEY_VERTEX;
    return d.y <= d.x ? HONEY_EDGE : HONEY_FACE;
}

float coxeterBound(vec3 p, int model, float cut){
    return honeyCut(p, model, cut);
}

// Fold to find the nearest site, then unfold that site into the
// original view. Sample the WHOLE object in a ball centred there.
vec3 honeyLocal(vec3 p, vec3 symbol, int model, float cut, vec3 center, vec4 site){
    if(honeyCut(p, model, cut) > 0.5*(model == 0 ? 1.0 - cut : cut)) return vec3(0);
    HoneyMirrors m = honeyMirrors(symbol);
    p = honeyPeriod(p, symbol, model, m);
    mat4 back;
    float parity;
    honeyFold(honeyPoint(p, model, m, center), m, false, back, parity);
    vec4 x = back*honeyLift(site.xyz);
    if(model == 0){
        vec3 a = hypTranslate(x.xyz/(1.0 + x.w), -center);
        return hypTranslate(p, -a)/site.w;
    }

    // Undo the tilt, then shift and dilate the half-space to send the
    // site to (0,0,1). Map that point to the centre of a local ball.
    x.yz = x.yz*mat2(m.side, vec2(-m.side.y, m.side.x));
    vec3 q = (x.w - x.z)*p - vec3(x.xy, 0);
    float qq = dot(q,q);
    return vec3(2.0*q.xy, qq - 1.0)/((qq + 1.0 + 2.0*q.z)*site.w);
}

// A Euclidean ball around the sample gives a hyperbolic step. Its
// nearest point in the hyperbolic metric is on the inward radial ray.
float honeyRepeat(vec3 p, int model, float cut, vec3 local, float scale, float d){
    float clip = honeyCut(p, model, cut);
    if(clip > 0.5*(model == 0 ? 1.0 - cut : cut)) return clip;
    d = max(d, length(local) - 1.0);
    float r = min(0.999999, length(local)*scale);
    float gap = abs(d)*scale;
    float t = gap/(1.0 - r*r + r*gap);
    float stepSize = sign(d)*2.0*atanh(min(t, 0.999999));
    // The unit motif occupies 80% of the site's inscribed radius R.
    // Other centres are at least 2R away and no closer to p than ours.
    float R = 2.5*atanh(scale);
    float neighbor = 0.2*R + abs(2.0*atanh(r) - R);
    return max(clip, honeyStep(p, model, min(stepSize, neighbor)));
}
