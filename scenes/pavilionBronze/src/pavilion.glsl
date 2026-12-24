// A triangular lattice of hexagon centers, two per rectangular period.
// Reflect into a 30 degree wedge of the nearest hexagon. Its corners
// are the center (0, 0), an edge midpoint (sqrt(3), 0), and (sqrt(3), 1).
vec2 hexWedge(vec2 p){
    float h = sqrt(3.0);
    vec2 period = vec2(2.0*h, 6);
    vec2 a = abs(mod(p + 0.5*period, period) - 0.5*period);
    vec2 b = 0.5*period - a;
    vec2 q = dot(a, a) < dot(b, b) ? a : b;
    vec2 n = vec2(-h, 1)*0.5;
    q -= 2.0*max(dot(q, n), 0.0)*n;
    n = vec2(-1, h)*0.5;
    return q - 2.0*max(dot(q, n), 0.0)*n;
}

// Fold into one chamber of {3, 6, 4}. The fourth mirror is a hemisphere
// about the threefold corner. Its squared radius is sec²(pi/4) = 2.
vec3 pavilionFold(vec3 p){
    vec3 corner = vec3(sqrt(3.0), 1, 0);
    for(int i = 0; i < 96; i++){
        p.xy = hexWedge(p.xy);
        vec3 v = p - corner;
        if(dot(v, v) >= 2.0) break;
        p = corner + 2.0*v/max(dot(v, v), 1e-16);
    }
    return p;
}

// The geodesic from a roof corner to its mirror image crosses the
// hemisphere at right angles. Put the corner at the hyperboloid origin
// so this geodesic is just a direction, normal to the mirror.
float archAxis(vec3 p, vec2 corner, float rise){
    vec3 q = (p - vec3(corner, 0))/rise;
    vec3 x = vec3(q.xy, 0.5*(dot(q, q) - 1.0))/q.z;

    vec2 offset = vec2(sqrt(3.0), 1) - corner;
    vec3 n = normalize(vec3(2.0*rise*offset, dot(offset, offset) - rise*rise - 2.0));
    return asinh(length(x - max(0.0, dot(x, n))*n));
}

// Distances to the roof, the trim and the columns.
vec3 pavilionParts(vec3 p, float span, float rise, float post, bool ornate, float bend){
    vec3 q = pavilionFold(hypHalfSpaceBend(p, vec2(0, bend)));
    // Signed distances to a vertical plane and a horizontal horosphere.
    float wall = asinh((q.x - span)/q.z);
    float level = log(q.z/rise);
    float court = asinh((q.x - 0.71*span)/q.z);
    float roof = max(max(wall, -court), abs(level) - 0.037);
    float border = min(abs(wall), abs(court));
    float eave = 0.7*length(vec2(border, level)) - 0.035;
    float rail = 0.7*length(vec2(wall, level - 0.18)) - 0.015;
    eave = min(eave, rail);

    // A short upright joins each roof corner to the rail.
    vec2 corner = vec2(span, span/sqrt(3.0));
    float axis = asinh(length(q.xy - corner)/q.z);
    float upright = max(axis - 0.025, abs(level - 0.09) - 0.09);
    float finial = 0.7*length(vec2(axis, level - 0.18)) - 0.045;
    if(!ornate){
        float tube = archAxis(q, corner, rise) - post;
        return vec3(roof, min(eave, min(upright, finial)), tube);
    }

    // A straight column with a flared capital and a collar.
    float column = max(axis - post, level);
    float capital = max(axis + 0.48*abs(level) - 2.0*post, level);
    float collar = max(axis - 1.55*post, abs(level + 0.22) - 0.028);
    column = min(column, upright);
    return vec3(roof, min(min(eave, collar), finial), min(column, 0.85*capital));
}

float pavilionDistance(vec3 p, float span, float rise, float post, bool ornate, float bend){
    if(p.z < 0.02) return 0.04 - p.z;
    vec3 d = pavilionParts(p, span, rise, post, ornate, bend);
    return max(0.04 - p.z, hypHalfSpaceStep(p, min(d.x, min(d.y, d.z))));
}

int pavilionPartData(vec3 q, float span, float rise, float post, bool ornate, float bend){
    vec3 d = pavilionParts(q, span, rise, post, ornate, bend);
    if(d.y <= min(d.x, d.z)) return 1;
    return d.x < d.z ? 0 : 2;
}

// Inlay along the edges of a polygon tiling of the boundary plane.
// coxeterDisk takes its origin at the edge midpoint (sqrt(3), 0).
bool pavilionInlay(vec2 p, float bend){
    p = hypHalfSpaceBend(vec3(p, 0), vec2(0, bend)).xy;
    vec2 u = vec2(p.x - sqrt(3.0), -p.y);
    bool atVertex;
    vec4 tile = coxeterDisk(u, vec3(3, 6, 4), atVertex);
    return tile.x >= 0.0 && tile.w < 0.022;
}
