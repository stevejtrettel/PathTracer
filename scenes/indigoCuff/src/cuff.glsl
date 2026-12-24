// Stop just inside the ideal boundary where the band coordinates diverge.
const float bandLimit = 0.342;
const float enamelEdge = 0.3405;

// One hexagon spans two inradii along the middle of the strip.
vec3 cuffPattern(vec3 q, int repeats){
    H2Triangle t = h2Triangle(6, 4, 2);
    float turns = float(repeats)*atan(q.x, q.z)/(2.0*PI);
    float span = 2.0*h2LineDistance(t.A, t.a);
    vec2 uv = vec2((turns - round(turns))*span*2.0/PI, q.y/bandLimit);
    vec3 p = h2Fold(h2Band(uv), t);

    float edge = h2LineDistance(p, t.a);
    float bead = h2PointDistance(p, t.B);
    float ring = h2PointDistance(p, t.A);
    // Reflection in the horizontal diameter closes each pointed petal.
    float petal = h2PointDistance(p, h2Disk(vec2(0.181, -0.117))) - 0.38;
    float wire = min(edge - 0.026, bead - 0.087);
    wire = min(wire, abs(ring - 0.734) - 0.015);
    wire = min(wire, min(abs(petal) - 0.012, ring - 0.112));
    // Bound the step by the smaller of the angular and vertical scales.
    float scale = min(bandLimit, 0.97*PI*PI/(span*float(repeats)));
    return vec3(scale*h2BandStep(uv, wire), ring, petal);
}

float wireRadius(float y){
    return 0.0022*cos(0.5*PI*y/bandLimit);
}

float cuffDistance(vec3 p, int repeats){
    float r = length(p.xz);
    float body = sdBox2D(vec2(r - 0.948, p.y), vec2(0.032, 0.353), 0.012);
    if(body > 0.018) return body - 0.004;
    if(r < 0.972 || abs(p.y) > enamelEdge) return body;
    float gap = cuffPattern(p, repeats).x;
    float rib = length(vec2(max(gap, 0.0), r - 0.98)) - wireRadius(p.y);
    return min(body, max(rib, abs(p.y) - enamelEdge));
}

int cuffPartData(vec3 q, int repeats){
    if(length(q.xz) < 0.976 || abs(q.y) > enamelEdge) return 1;
    vec3 d = cuffPattern(q, repeats);
    if(d.x < wireRadius(q.y) + 0.000015) return 1;
    if(d.z < 0.0) return 2;
    if(d.y < 0.734) return 3;
    return 0;
}
