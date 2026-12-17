// Turn a 2D profile into a solid: revolve it, extrude it, bend or twist it.

// Revolution: the (radius, height) point to give a 2D profile, to spin it
// about the y axis at offset w.
vec2 opRevolution(vec3 p, float w){
    return vec2(length(p.xz) - w, p.y);
}

// Extrude an xy profile along z. Rounding preserves the outer dimensions.
float opExtrusion(float sdf2d, float pz, float h, float rounding){
    vec2 w = vec2(sdf2d, abs(pz) - h) + rounding;
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - rounding;
}

// A bend is a revolution clipped to a sector centered on +x. Fold z
// so we only need the nearer end plane, even for angles over 180 degrees.
float opBend(float revolved, vec3 p, float angle){
    if(angle >= 2.0*PI) return revolved;
    float a = 0.5*angle;
    float end = abs(p.z)*cos(a) - p.x*sin(a);
    return max(revolved, end);
}

// The angle changes by k radians per unit of z. To compare p with a
// point dz away, rotate p into that slice. This costs at most r*|k*dz|
// in addition to the xy shift. Cauchy-Schwarz gives the divisor below.
float opTwistedExtrusion(float profile, vec3 p, float k, float halfDepth){
    float stretch = sqrt(1.0 + k*k*dot(p.xy, p.xy));
    return max(profile/stretch, abs(p.z) - halfDepth);
}
