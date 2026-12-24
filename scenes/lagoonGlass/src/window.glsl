// A is the octagon center, B a corner and C an edge midpoint.
// Reflect a circular arc across AC to make a pointed lancet.
vec4 windowLines(vec2 uv, float shift, out float radius){
    H2Triangle t = h2Triangle(8, 3, 2);
    float parity, crossings;
    vec3 v = h2Fold(h2TranslateX(h2Disk(uv), shift), t, parity, crossings, radius);
    float petal = h2PointDistance(v, h2Disk(vec2(0.212, -0.23))) - 0.59;
    return vec4(h2PointDistance(v, t.A), h2PointDistance(v, t.B),
                h2LineDistance(v, t.a), petal);
}

float cameGap(vec4 d, float width){
    float rim = min(d.z - 1.25*width, abs(d.z - 0.055) - 0.54*width);
    float arc = min(abs(d.w), abs(d.w + 0.038)) - 0.68*width;
    float gap = min(abs(d.x - 0.68) - 0.62*width, min(rim, arc));
    if(d.y < 0.112) gap = 1.;
    if(d.x < 0.135) gap = abs(d.x - 0.089) - 0.55*width;
    return min(gap, min(abs(d.x - 0.135), abs(d.y - 0.112)) - width);
}

// Cast lead sits proud of both faces. It owns the interface with the glass.
void windowDistance(vec3 p, float shift, float width, out float lead, out float pane){
    float r = length(p.xy);
    float z = abs(p.z);
    lead = max(r - 0.982, z - 0.009);
    pane = max(r - 0.982, z - 0.005);
    if(lead > 0.001) return;
    float radius;
    float gap = cameGap(windowLines(p.xy, shift, radius), width);
    float edge = h2DiskStep(p.xy, gap);
    lead = max(lead, edge);
    pane = max(pane, -lead);
}

// Streaks follow the draw direction of each colored sheet. The pattern
// lives in window coordinates so it never mirrors at a chamber boundary.
vec3 drawnSheet(vec2 uv, float angle){
    float c = cos(angle), s = sin(angle);
    vec2 p = mat2(c, s, -s, c)*uv;
    p.y += 0.033*(fbm(vec3(6.*p, angle)) - 0.5);
    return vec3(p, angle);
}

float glassRipple(vec3 q){
    // Independent surfaces keep the two refractions from cancelling.
    vec3 p = drawnSheet(q.xy, 0.48);
    p.z += sign(q.z)*3.4;
    return fbm2(p*vec3(20., 39., 1.)) + 0.23*fbm2(p*vec3(29., 108., 1.))
        + 0.11*valueNoise(165.*p);
}

vec3 windowDye(vec3 q, float shift, float streaks){
    float radius;
    vec4 d = windowLines(q.xy, shift, radius);
    vec3 dye = vec3(0.004, 0.026, 0.065);
    if(d.x > 0.68) dye = vec3(0.016, 0.18, 0.185);
    if(d.z < 0.055) dye = vec3(0.43, 0.255, 0.103);
    if(d.w < 0.) dye = vec3(0.63, 0.79, 0.71);
    if(d.w < -0.038){
        float tint = 0.5 + 0.5*cos(2.1*radius);
        dye = mix(vec3(0.018, 0.19, 0.3), vec3(0.042, 0.38, 0.26), tint);
    }
    if(d.x < 0.135 || d.y < 0.112) dye = vec3(0.47, 0.245, 0.064);
    if(d.x < 0.089) dye = vec3(0.17, 0.068, 0.021);
    // Neighboring rings use different cuts. Keep a shared vertex medallion
    // continuous where three octagons meet.
    float cut = d.y < 0.112 ? 0. : 1.65*sin(3.1*radius);
    vec3 p = drawnSheet(q.xy, 0.48 + cut + 4.2*dye.r + 2.5*dye.g);
    float cloud = fbm(9.*p) - 0.47;
    float cord = fbm(vec3(14., 86., 1.)*p) - 0.47;
    float thread = valueNoise(vec3(28., 240., 1.)*p) - 0.5;
    float density = clamp(1.1 + streaks*(1.55*cloud + 1.35*cord + 0.29*thread), 0.46, 2.2);
    // Tiny elongated seeds locally shorten the path through the pigment.
    float seed = worley(vec3(p.x, 2.3*p.y, p.z), 29.);
    density *= 1. - 0.54*(1. - smoothstep(0.036, 0.116, seed));
    return -100.*density*log(dye);
}
