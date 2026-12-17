// Cube faces and the exterior of this sphere meet at pi/5.
float carvedGasketDistance(vec3 p,float width){
    const float m=6.-2.*sqrt(5.);
    float rho=sqrt(3.-m);
    float rr=dot(p,p);
    if(rr<1e-12) return -width;
    float invScale=rr/3.;
    vec3 q=p/invScale+1.;
    float clearance=0.;
    for(int i=0;i<48;i++){
        q-=2.*round(q*0.5);
        // Open balls about the corners are orthogonal to the mirror.
        // Magnification-corrected depth gives a local step estimate.
        float depth=rho-length(abs(q)-1.);
        clearance=max(clearance,depth*invScale);
        float k=dot(q,q)/m;
        if(k>=1. || k<1e-14 || invScale<width*0.1) break;
        q/=k;
        invScale*=k;
    }
    return min(0.25*sqrt(rr),0.4*(clearance-width));
}
