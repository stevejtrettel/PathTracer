// In band coordinates a horizontal shift is already a translation.
vec3 planeTilingPoint(vec2 p, bool band, float slide){
    if(band) return h2Band(p + vec2(2.0*slide/PI,0));
    return h2TranslateX(h2Disk(p),slide);
}

struct PlaneTile {
    vec3 sides;       // distances to mirrors opposite corners A, B, C
    vec3 corners;     // distances to A, B, C
    float parity;     // alternating triangles
    float crossings;  // number of polygon sides crossed
    float radius;     // distance of A from the central A
};

PlaneTile planeTilingFold(vec3 p, vec3 orders){
    H2Triangle t = h2Triangle(orders);
    PlaneTile tile;
    p = h2Fold(p,t,tile.parity,tile.crossings,tile.radius);
    tile.sides = vec3(h2LineDistance(p,t.a),
                      h2LineDistance(p,t.b),
                      h2LineDistance(p,t.c));
    tile.corners = vec3(h2PointDistance(p,t.A),
                        h2PointDistance(p,t.B),
                        h2PointDistance(p,t.C));
    return tile;
}

// For {p,q}, angles are pi/p, pi/q, pi/2. Only mirror A separates
// polygons. B is a polygon vertex, C an edge midpoint.
vec2 planeFeatures(PlaneTile tile, bool triangles){
    vec3 d = tile.sides, v = tile.corners;
    if(!triangles) return vec2(d.x,v.y);
    return vec2(min(d.x,min(d.y,d.z)), min(v.x,min(v.y,v.z)));
}

// Clip a sliver before infinity. The band is a finite window.
float planeClip(vec2 p, float extent){
    if(extent == 0.0) return length(p)-0.998;
    return max(abs(p.x)-extent,abs(p.y)-0.998);
}

vec2 planeChart(vec2 p, float extent){
    if(extent == 0.0) return p*min(1.0,0.998/max(length(p),1e-8));
    return clamp(p, -vec2(extent,0.998), vec2(extent,0.998));
}

// Convert a hyperbolic clearance to a safe planar step. In the band,
// the metric is |du|/cos(u.y). Moving towards the nearer rim gives
// the greatest hyperbolic distance for a given Euclidean displacement.
float planeStep(vec2 p, bool band, float d){
    if(!band) return h2DiskStep(p,d);
    float t = tanh(0.5*abs(d));
    float y = 0.5*PI*abs(p.y);
    return sign(d)*(4.0/PI)*atan(cos(y)*t,1.0+sin(y)*t);
}

// parts = face switch, edge half-width, vertex radius.
// depth and relief are Euclidean. The pattern widths are hyperbolic.
float planeTilingBound(vec3 p, float extent, float depth, float relief){
    return max(planeClip(p.xy,extent),abs(p.z)-depth-2.0*relief);
}

float planeTilingDistance(vec3 p, vec3 orders, int triangles, float extent, float slide, vec3 parts, float depth, float relief){
    float clip = planeClip(p.xy,extent);
    float z = abs(p.z)-depth;
    if(parts.x > 0.0 && relief == 0.0) return max(clip,z);
    vec2 u = planeChart(p.xy,extent);
    vec3 x = planeTilingPoint(u,extent > 0.0,slide);
    vec2 gaps = planeFeatures(planeTilingFold(x,orders),triangles == 1) - parts.yz;
    float d = parts.x > 0.0 ? z : 1e6;
    if(parts.y > 0.0) d = min(d,max(planeStep(u,extent > 0.0,gaps.x), z-relief));
    if(parts.z > 0.0) d = min(d,max(planeStep(u,extent > 0.0,gaps.y), z-2.0*relief));
    return max(clip,d);
}

// A material can also ask for the three mirror and corner distances.
PlaneTile planeTilingChamberData(vec3 q, vec3 orders, float extent, float slide){
    vec2 u = planeChart(q.xy,extent);
    return planeTilingFold(planeTilingPoint(u,extent > 0.0,slide),orders);
}

// tileData.x = 0 face, 1 edge, 2 vertex. y is a polygon checker
// for even q, z the centre radius, w the triangle checker.
vec4 planeTilingTileData(vec3 q, vec3 orders, int triangles, float extent, float slide, vec3 parts, float depth, float relief){
    PlaneTile tile = planeTilingChamberData(q,orders,extent,slide);
    vec2 gap = planeFeatures(tile,triangles == 1) - parts.yz;
    float part = 0.0;
    if(parts.y > 0.0 && gap.x <= 0.0) part = 1.0;
    if(parts.z > 0.0 && gap.y <= 0.0) part = 2.0;
    // On a vertical riser the sample can be just outside the outline.
    float z = abs(q.z)-depth;
    if(part == 0.0 && (parts.x == 0.0 || z > 0.5*relief && relief > 0.0)){
        part = parts.y > 0.0 && (parts.z == 0.0 || gap.x < gap.y) ? 1.0 : 2.0;
    }
    if(parts.z > 0.0 && relief > 0.0 && z > 1.5*relief) part = 2.0;
    float checker = triangles == 1 ? tile.parity : mod(tile.crossings,2.0);
    return vec4(part,checker,tile.radius,tile.parity);
}
