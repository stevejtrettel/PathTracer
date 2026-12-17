// Start with open unit balls at 2 Z^3. Invert at the origin to
// exchange its ball with the exterior. The unit cube about each
// interstice has corners (+/-1,+/-1,+/-1) in fold coordinates.
// The mirror of squared radius 2 is orthogonal to all 8 corner balls.
float cubicFoamDistance(vec3 p,float skin,int steps){
    float rr=dot(p,p);
    if(rr>=1.) return sqrt(rr)-1.-skin;
    if(rr<1e-12) return -skin;
    vec3 q=p/rr+1.;
    float invScale=rr;
    // Coefficients of |p|² in (|q|²,q,1) / magnification.
    float a=3., c=1.;
    vec3 b=vec3(1.);
    for(int i=0;i<steps;i++){
        vec3 t=2.*round(0.5*q);
        a+=dot(t,c*t-2.*b);
        b-=c*t;
        q-=t;
        vec3 corner=mix(vec3(-1),vec3(1),greaterThanEqual(q,vec3(0)));
        vec3 d=q-corner;
        float h=1.-dot(d,d);
        if(h>0.){
            // The pulled-back ball has bend k. Recover r-|p-centre|
            // from normalized power without subtracting nearly equal radii.
            float k=a-2.*dot(b,corner)+2.*c;
            float power=h*invScale;
            return power/(1.+sqrt(max(0.,1.-k*power)))-skin;
        }
        float halfNorm=0.5*dot(q,q);
        if(halfNorm<1e-10) break;
        invScale*=halfNorm;
        float oldA=a;
        a=2.*c;
        c=0.5*oldA;
        q/=halfNorm;
    }
    return -skin;
}
