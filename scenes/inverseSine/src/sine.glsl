// sin(u+iv) = sin(u)cosh(v) + i cos(u)sinh(v).
// The distances to ±1 are cosh(v) ∓ sin(u). Fold the chosen height
// into [-π/2, π/2] to find the nearest real part among all branches.
vec2 sineCoord(vec3 p, float rise){
    vec2 z = vec2(p.x, -p.z);
    float c = max(1.0, 0.5*(length(z - vec2(1, 0)) + length(z + vec2(1, 0))));
    float u = asin(clamp(z.x/c, -1.0, 1.0));
    float k = floor((p.y/rise + 0.5*PI)/PI);
    return vec2(k*PI + (mod(k, 2.0) < 1.0 ? u : -u), acosh(c));
}

void sineGlassDistance(vec3 p, float rise, float width, out float rim, out float sheet){
    vec2 z = vec2(p.x, -p.z);
    vec2 coord = sineCoord(p, rise);
    float gap = abs(p.y - rise*coord.x);
    float denom = length(z - vec2(1, 0))*length(z + vec2(1, 0));
    float scale = sqrt(1.0 + rise*rise/max(denom, 0.0001));
    // The cut follows an ellipse of constant |Im w|.
    float cut = max(
        1.36*(length(z/vec2(sqrt(1.0 + 1.36*1.36), 1.36)) - 1.0),
        abs(p.y) - 1.36*PI*rise
    );
    float wire = length(vec2(cut, gap/scale)) - 0.035;
    float slab = max(cut, (gap - width)/scale);
    rim = 0.5*wire;
    sheet = 0.5*max(slab, -wire);
}
