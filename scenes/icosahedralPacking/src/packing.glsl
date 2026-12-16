// For a normalized cap b, dot(b.xyz,u)>b.w defines the open disk.
// |b.xyz|^2-b.w^2=1. Neighbouring vertices are distance 2 apart,
// so their planes meet the sphere at a common edge midpoint direction.
float packingDistance(vec3 p,int steps,float width){
    float rho=length(p);
    float slab=abs(rho-1.)-width;
    if(slab>0.06 || rho<0.1) return slab;
    const float f=1.61803398875;
    const float g=f-1.;
    // Fold into the positive octant. The closest of the four possible
    // face normals selects one of the twenty spherical triangles.
    p=abs(p);
    vec3 scores=f*p.yzx+g*p.zxy;
    float corner=p.x+p.y+p.z;
    vec3 a=vec3(0,1,f), b=a.zxy, c=a.yzx;
    if(max(scores.x,max(scores.y,scores.z))>corner){
        if(scores.y>=max(scores.x,scores.z)) p=p.yzx;
        else if(scores.z>scores.x) p=p.zxy;
        b=vec3(-1,f,0);
    }
    // The smaller of the two circles tangent to a,b,c lies on their
    // symmetry axis. Its angular radius is face circumradius minus
    // atan(1/f). The w coordinate equals the cotangent of that angle.
    const float w=3.*f+2.*sqrt(3.*f*f-1.);
    vec3 axis=normalize(a+b+c);
    vec4 caps[4]=vec4[4](vec4(a,f),vec4(b,f),vec4(c,f),vec4(axis*sqrt(1.+w*w),w));
    vec3 u=p/rho;
    for(int k=0;k<=steps;k++){
        int far=0;
        float largest=-1.;
        vec4 sum=vec4(0);
        for(int i=0;i<4;i++){
            if(i==3 && steps==0) break;
            vec4 v=caps[i];
            sum+=v;
            float power=v.w-dot(v.xyz,u);
            if(power<0.002 && length(cross(v.xyz,u))<1.){
                vec2 local=vec2(dot(v.xyz,p),length(cross(v.xyz,p)));
                return length(local-vec2(v.w,1.))/length(v.xyz)-width;
            }
            if(power>largest){largest=power;far=i;}
        }
        if(k+1>=steps) break;
        vec4 next=2.*sum-3.*caps[far];
        if(next.w*width>1.) break;
        caps[far]=next;
    }
    return slab;
}
