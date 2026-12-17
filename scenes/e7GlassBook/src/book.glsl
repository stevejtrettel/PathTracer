// Rotate the chosen ray to the positive real axis. Leave it out of
// the paper distance so the glass contains no coincident paper sheet.
vec2 bookValue(vec3 p, int page){
    float angle = PI + float(page - 1)*PI/4.;
    return cMul(exceptionalValue(p), vec2(cos(angle), -sin(angle)));
}

float shortLeavesDistance(vec3 p, int page){
    vec2 f = bookValue(p, page);
    float a = milnor_angle(f)*8.;
    float ray = floor(a + 0.5);
    if(ray == 0.) ray = a < 0. ? -1. : 1.;
    return milnor_step(p, length(f)*sin((a - ray)*PI/4.), 4, 4);
}

int shortLeavesPageData(vec3 q, int page){
    float a = milnor_angle(exceptionalValue(q))*8.;
    return int(mod(floor(a + 0.5) + 4., 8.));
}

float shortCutDistance(vec3 p, float reach){
    return milnor_step(p, length(exceptionalValue(p)) - reach, 4, 4);
}

void bookCastDistance(vec3 p, int page, float width, out float knot, out float ring, out float sheet){
    vec2 f = bookValue(p, page);
    float strip = length(vec2(min(f.x, 0.), f.y)) - width;
    knot = milnor_step(p, length(milnor_value(p, 2, 3)) - 0.088, 2, 3);
    ring = length(vec2(length(p.xy) - 1., p.z)) - 0.048;
    sheet = max(max(milnor_step(p, strip, 4, 4), -min(knot, ring)), length(p) - 4.5);
}
