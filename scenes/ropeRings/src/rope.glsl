// A torus in the xy plane. Walk once around its large circle and the
// pattern advances by 'twist' ribs. Integer counts close both seams.
float ropeCut(vec3 p, float d, float majorRadius, int ribs, int twist, float depth){
    float r = length(p.xy);
    vec2 section = vec2(r - majorRadius, p.z);
    float t = length(section);
    float u = r > 0.0 ? atan(p.y, p.x) : 0.0;
    float v = t > 0.0 ? atan(section.y, section.x) : 0.0;
    float phase = float(ribs)*v + float(twist)*u;

    // Fade the cuts near either axis, where the angle is undefined.
    // The angle gradients are orthogonal, with lengths 1/r and 1/t.
    float width = 0.12;
    float fade = min(1.0, min(r,t)/width);
    float groove = 0.5 - 0.5*cos(phase);
    float slope = (1.0 + 0.5*length(vec2(ribs,twist)))/width;
    return (d + depth*fade*groove)/(1.0 + depth*slope);
}
