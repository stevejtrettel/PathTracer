// Draw the skeleton, decorate the floor or repeat a shape at a site.
// The chamber and its reflections live in math/coxeter.glsl.
const int HONEYCOMB_FACE = 0;
const int HONEYCOMB_EDGE = 1;
const int HONEYCOMB_VERTEX = 2;
const int HONEYCOMB_CELL = 3;

float honeycombBound(vec3 p, int model, float cut){
    return model == 0 ? length(p) - cut : cut - p.z;
}

// Return parity, distance to the nearest side and distance to the diagonal.
// Both distances are Euclidean in the folded unit square.
vec3 honeycombSquareInlay(vec2 point, float r){
    float radius = 1.0/cos(PI/r);
    float parity;
    vec3 p = vec3(point,0);
    if(!coxeterSquareFold(p, radius, parity)) return vec3(-1);
    float diagonal = (1.0 - p.x - p.y)/sqrt(2.0);
    float circle = abs(length(p.xy - vec2(0,1)) - radius);
    float edge = min(min(p.x,p.y), min(diagonal, circle));
    return vec3(parity, edge, diagonal);
}

vec3 honeycombBoundary(vec2 p, vec3 symbol, vec2 bend, bool squareInlay){
    vec2 u = hypHalfSpaceBend(vec3(p,0), bend).xy;
    if(squareInlay){
        CoxeterMirrors m = coxeterMirrors(symbol);
        float side = -m.slant.w/m.slant.x;
        return honeycombSquareInlay(-u/side, symbol.z);
    }
    bool atVertex;
    vec4 tile = coxeterDisk(u,symbol,atVertex);
    float edge = min(tile.y,min(tile.z,tile.w));
    return vec3(tile.x,edge,tile.y);
}

// The nearest face is y=0. The edge is the x axis. Vertex and cell
// centers are the chamber corners supplied by the scene builder.
vec4 honeycombParts(vec3 p, vec3 symbol, int model, vec3 center, vec3 vertex, vec4 widths){
    vec4 x = coxeterChamber(p, symbol, model, center);
    vec3 q = hypProject(x);
    vec4 d = vec4(1e6);
    if(widths.x > 0.0) d.x = asinh(abs(x.y)) - widths.x;
    if(widths.y > 0.0) d.y = asinh(length(x.yz)) - widths.y;
    if(widths.z > 0.0) d.z = hypDistance(q, vertex) - widths.z;
    if(widths.w > 0.0) d.w = hypDistance(q, center) - widths.w;
    return d;
}

float honeycombDistance(vec3 p, vec3 symbol, int model, float cut, vec3 center, vec3 vertex, vec4 widths){
    float clip = honeycombBound(p, model, cut);
    if(clip > 0.5*(model == 0 ? 1.0 - cut : cut)) return clip;
    vec4 d = honeycombParts(p, symbol, model, center, vertex, widths);
    float nearest = min(min(d.x,d.y), min(d.z,d.w));
    return max(clip, hypStep(p, model, nearest));
}

int honeycombPartData(vec3 q, vec3 symbol, int model, vec3 center, vec3 vertex, vec4 widths){
    vec4 d = honeycombParts(q, symbol, model, center, vertex, widths);
    if(d.w <= min(d.x, min(d.y,d.z))) return HONEYCOMB_CELL;
    if(d.z <= min(d.x,d.y)) return HONEYCOMB_VERTEX;
    return d.y <= d.x ? HONEYCOMB_EDGE : HONEYCOMB_FACE;
}

// Fold to find the nearest site, then unfold that site into the
// original view. Sample the whole object in a ball centered there.
vec3 honeycombLocal(vec3 p, vec3 symbol, int model, float cut, vec3 center, vec4 site){
    if(honeycombBound(p, model, cut) > 0.5*(model == 0 ? 1.0 - cut : cut)) return vec3(0);
    CoxeterMirrors m = coxeterMirrors(symbol);
    p = coxeterPeriod(p, symbol, model, m);
    mat4 back;
    float parity;
    coxeterFold(coxeterPoint(p, model, m, center), m, false, back, parity);
    vec4 x = back*hypLift(site.xyz);
    if(model == 0){
        vec3 a = hypTranslate(hypProject(x), -center);
        return hypTranslate(p, -a)/site.w;
    }

    // Undo the tilt, then shift and dilate the half-space to send the
    // site to (0,0,1). Map that point to the center of a local ball.
    x.yz = x.yz*mat2(m.side, vec2(-m.side.y, m.side.x));
    vec3 q = (x.w - x.z)*p - vec3(x.xy, 0);
    float qq = dot(q,q);
    return vec3(2.0*q.xy, qq - 1.0)/((qq + 1.0 + 2.0*q.z)*site.w);
}

// A Euclidean ball around the sample gives a hyperbolic step. Its
// nearest point in the hyperbolic metric is on the inward radial ray.
float honeycombRepeat(vec3 p, int model, float cut, vec3 local, float scale, float d){
    float clip = honeycombBound(p, model, cut);
    if(clip > 0.5*(model == 0 ? 1.0 - cut : cut)) return clip;
    d = max(d, length(local) - 1.0);
    float r = min(0.999999, length(local)*scale);
    float gap = abs(d)*scale;
    float t = gap/(1.0 - r*r + r*gap);
    float stepSize = sign(d)*2.0*atanh(min(t, 0.999999));
    // The unit motif occupies 80% of the site's inscribed radius R.
    // Other centers are at least 2R away and no closer to p than ours.
    float R = 2.5*atanh(scale);
    float neighbor = 0.2*R + abs(2.0*atanh(r) - R);
    return max(clip, hypStep(p, model, min(stepSize, neighbor)));
}
