// The closest point of the residual set to p is on the circle bounding
// the cap containing p/|p|. Outside the open caps, use the sphere itself.
float shellDistance(vec3 p,int steps,float width){
    float rho=length(p);
    float slab=abs(rho-1.)-width;
    if(slab>0.06 || rho<0.1) return slab;
    // Work in the integral tetrahedral basis so repeated replacements
    // preserve the cap coefficients exactly. Aim a triangular gap at +z.
    const float y=1.414213562;
    p=vec3(dot(p,vec3(0.707106781,-0.408248290,-0.577350269)),
           dot(p,vec3(-0.707106781,-0.408248290,-0.577350269)),
           dot(p,vec3(0.,0.816496581,-0.577350269)));
    vec4 caps[4]=vec4[4](vec4(1,1,1,1),vec4(1,-1,-1,1),
        vec4(-1,1,-1,1),vec4(-1,-1,1,1));
    vec3 u=p/rho;
    for(int k=0;k<=steps;k++){
        int far=0;
        float largest=-1.;
        vec4 sum=vec4(0);
        for(int i=0;i<4;i++){
            vec4 b=caps[i];
            sum+=b;
            float power=b.w-dot(b.xyz,u);
            // Cross product avoids subtracting two large, nearly equal
            // numbers to test membership in a very small cap.
            if(power<0.001 && length(cross(b.xyz,u))<y){
                float n=length(b.xyz);
                vec2 local=vec2(dot(b.xyz,p),length(cross(b.xyz,p)))/n;
                return length(local-vec2(b.w,y)/n)-width;
            }
            if(power>largest){largest=power;far=i;}
        }
        vec4 next=2.*sum-3.*caps[far];
        if(next.w*width>y || next.w>10000.) break;
        caps[far]=next;
    }
    return slab;
}
