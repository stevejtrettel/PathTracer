// Same outside radius in all four views. In folded coordinates the
// inversion mirror has radius sqrt(m) and the open corner balls have
// radius rho. Their squared radii sum to the squared corner norm, 3.
float mirrorGasketDistance(vec3 p,float width,int order,float cut){
    // Rescale a spherical section to fill the same frame.
    float fraction=1.-cut*0.65;
    p*=fraction;
    width*=fraction;
    float cs=cos(3.14159265/float(order));
    float m=order==4 ? 2. : 1./(cs*cs);
    float rho=sqrt(3.-m);
    float L=2.473*rho;
    float rr=dot(p,p);
    if(rr<1e-12) return -width/fraction;
    float invScale=rr/L;
    vec3 q=p/invScale+1.;
    // Quadratic coefficients of (|q|²,q,1) / magnification.
    float a=3./L, c=1./L;
    vec3 b=vec3(c);
    float clearance=0.;
    for(int i=0;i<48;i++){
        vec3 t=2.*round(q*0.5);
        a+=dot(t,c*t-2.*b);
        b-=c*t;
        q-=t;
        vec3 corner=mix(vec3(-1.),vec3(1.),greaterThanEqual(q,vec3(0.)));
        vec3 d=q-corner;
        float h=rho*rho-dot(d,d);
        if(h>0.){
            // Signed bend and normalized power of the pulled-back ball.
            float bend=(a-2.*dot(b,corner)+m*c)/rho;
            float power=h*invScale/rho;
            float depth=power/(1.+sqrt(max(0.,1.-bend*power)));
            clearance=max(clearance,depth);
        }
        float k=dot(q,q)/m;
        if(k>=1. || k<1e-14 || invScale<width*0.1) break;
        q/=k;
        invScale*=k;
        float oldA=a;
        a=m*c;
        c=oldA/m;
    }
    float field=0.75*(clearance-width);
    if(cut>0.) field=max(field,length(p)-2.473*fraction);
    return field/fraction;
}
