// Depth inside an open corner ball, measured back in the original
// coordinates. The corners of [-1,1]³ have squared norm 3. Orthogonality
// to the inversion mirror gives each ball squared radius 3 - mirror2.
// See docs/coxeter-gaskets.md for the pullback of a sphere.
float cubicCavityDepth(vec3 p, float mirror2, float view2, int steps, float resolution){
    float r2 = dot(p,p);
    if(r2 < 1e-12) return 0.0;

    // Invert the lattice so one corner ball becomes the exterior.
    float radius = sqrt(3.0 - mirror2);
    float invScale = r2/view2;
    vec3 q = p/invScale + 1.0;

    // a, b, c are the coefficients of |p|² in invScale times
    // (|q|², q, 1). They transform along with the point.
    float a = 3.0/view2;
    float c = 1.0/view2;
    vec3 b = vec3(c);
    float deepest = 0.0;
    for(int i=0; i<steps; i++){
        vec3 shift = 2.0*round(0.5*q);
        q -= shift;
        a += dot(shift, c*shift - 2.0*b);
        b -= c*shift;

        vec3 corner = mix(vec3(-1), vec3(1), greaterThanEqual(q,vec3(0)));
        vec3 delta = q - corner;
        float inside = radius*radius - dot(delta,delta);
        if(inside > 0.0){
            // Solve power = 2*depth - bend*depth² without subtracting
            // nearly equal numbers near a sphere boundary.
            float power = inside*invScale/radius;
            float bend = (a - 2.0*dot(b,corner) + mirror2*c)/radius;
            float depth = power/(1.0 + sqrt(max(0.0, 1.0 - bend*power)));
            if(mirror2 == 2.0) return depth; // Tangent balls have disjoint interiors.
            deepest = max(deepest, depth);
        }

        float k = dot(q,q)/mirror2;
        if(k >= 1.0 || k < 1e-14 || invScale < resolution) break;
        q /= k;
        invScale *= k;
        float oldA = a;
        a = mirror2*c;
        c = oldA/mirror2;
    }
    return deepest;
}
