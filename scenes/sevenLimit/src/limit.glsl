// Unit inversion only. Infinity belongs to this limit set.
float sphericalLimitDistance(vec3 p, float radius, bool clipBall, float extent, float width, int folds){
    float m = 1./(radius*radius);
    float rho = sqrt(3. - m);
    float rr = dot(p, p);
    if(clipBall && rr > (extent + 0.01)*(extent + 0.01)) return sqrt(rr) - extent;
    if(rr < 1e-12) return -width;
    float invScale = rr;
    vec3 q = p/invScale;
    // Quadratic coefficients of (|q|², q, 1) / magnification.
    float a = 0., c = 1.;
    vec3 b = vec3(0.);
    float clearance = 0.;
    for(int i = 0; i < folds; i++){
        vec3 t = 2.*round(q*0.5);
        a += dot(t, c*t - 2.*b);
        b -= c*t;
        q -= t;
        vec3 corner = mix(vec3(-1.), vec3(1.), greaterThanEqual(q, vec3(0.)));
        vec3 d = q - corner;
        float h = rho*rho - dot(d, d);
        if(h > 0.){
            // Signed bend and normalized power of the pulled-back ball.
            float bend = (a - 2.*dot(b, corner) + m*c)/rho;
            float power = h*invScale/rho;
            float depth = power/(1. + sqrt(max(0., 1. - bend*power)));
            clearance = max(clearance, depth);
        }
        float k = dot(q, q)/m;
        // Stop once the remaining detail is well below the chosen thickness.
        if(k >= 1. || k < 1e-14 || invScale < width*0.05) break;
        q /= k;
        invScale *= k;
        float oldA = a;
        a = m*c;
        c = oldA/m;
    }
    float field = 0.75*(clearance - width);
    return clipBall ? max(sqrt(rr) - extent, field) : field;
}
