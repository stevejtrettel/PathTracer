// Distances are measured on the round S³, before stereographic projection.
// The trefoil is (ia exp(3it), b exp(2it)), with a² = b³ and a² + b² = 1.
float bindingMix(vec3 p){
    vec4 x = invStereo(p);
    vec2 z = x.wz, w = x.xy;
    float a = 0.6558656181*length(z);
    float b = 0.7548776662*length(w);

    // Align the z phase. Of the three lifts, the nearest w phase misses
    // by d <= pi/3.
    float turns = (3.*cArg(w) - 2.*cArg(z) + PI)/(2.*PI);
    float d = abs(fract(turns + 0.5) - 0.5)*(2.*PI/3.);

    // Turning by t toward that lift trades z error for w error. The dot
    // product is concave on 0 <= t <= d/2, so bisect its derivative.
    float lo = 0., hi = 0.5*d;
    for(int i = 0; i < 11; i++){
        float t = 0.5*(lo + hi);
        if(2.*b*sin(d - 2.*t) > 3.*a*sin(3.*t)) lo = t;
        else hi = t;
    }
    float t = 0.5*(lo + hi);
    float knot = acos(min(1., a*cos(3.*t) + b*cos(d - 2.*t)));
    float ring = asin(min(1., length(z)));
    return ring/(ring + knot);
}
