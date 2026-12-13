// Milnor open book of F(z,w) = z^m + w^n on the unit 3-sphere.
// Project from (1,0) in C², away from the binding. m,n >= 2.
vec2 milnor_value(vec3 p, int m, int n){
    float r2 = dot(p,p);
    vec2 z = vec2(r2 - 1.0, 2.0*p.z)/(1.0 + r2);
    vec2 w = 2.0*p.xy/(1.0 + r2);
    return cPow(z,m) + cPow(w,n);
}

// On the closed unit ball ||DF|| <= max(m,n), since
// |z|^(2m-2) + |w|^(2n-2) <= 1. Divide the distance in C by
// this bound, then pull the chord back as in hopfFiberDistance.
float milnor_step(vec3 p, float d, int m, int n){
    float chord = d/float(max(m,n));
    float s = 1.0 + dot(p,p);
    return s*chord/(2.0 + sqrt(s)*abs(chord));
}

// A solid neighbourhood of the link. Radius is measured in C.
float milnorBindingDistance(vec3 p, int m, int n, float radius){
    return milnor_step(p, length(milnor_value(p,m,n)) - radius, m,n);
}

vec2 milnorBindingValueData(vec3 q, int m, int n){
    return milnor_value(q,m,n);
}

// Phase in turns. Use the nearest of count equally spaced rays.
// At F = 0 every page meets, so the choice of angle is immaterial.
float milnor_angle(vec2 f){
    return cArg(f)/(2.0*PI);
}

// For surfaces only. The sign orients a page locally. Its magnitude
// is continuous even where the closest page switches.
float milnorPagesDistance(vec3 p, int m, int n, int count, float phase){
    vec2 f = milnor_value(p,m,n);
    float a = (milnor_angle(f) - phase)*float(count);
    float angle = (fract(a + 0.5) - 0.5)*(2.0*PI/float(count));
    // Behind a single ray the closest point is its endpoint, not the
    // opposite page. Clamp the angle before taking its sine.
    float d = length(f)*sin(clamp(angle, -0.5*PI, 0.5*PI));
    return milnor_step(p, d, m,n);
}

int milnorPagesPageData(vec3 q, int m, int n, int count, float phase){
    float a = (milnor_angle(milnor_value(q,m,n)) - phase)*float(count);
    return int(mod(floor(a + 0.5), float(count)));
}
