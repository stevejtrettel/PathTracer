// The trefoil, the circle, and a glass sheet along the page where F is real and negative.
void eSevenCastDistance(vec3 p, float width, out float knot, out float ring, out float sheet){
    vec2 f = exceptionalValue(p);
    float strip = length(vec2(max(f.x, 0.), f.y)) - width;
    knot = milnor_step(p, length(milnor_value(p, 2, 3)) - 0.088, 2, 3);
    ring = length(vec2(length(p.xy) - 1., p.z)) - 0.048;
    sheet = max(milnor_step(p, strip, 4, 4), -min(knot, ring));
}
