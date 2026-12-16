// Evaluate normalized power once. Descartes replacement acts on power
// and bend together. The slot gives a consistent four-colouring.
vec3 diskAt(vec2 p,int steps){
    vec4 seed[4]=vec4[4](PLANE_SEED);
    vec2 pair[4];
    for(int i=0;i<4;i++){
        vec4 b=seed[i];
        pair[i]=vec2(0.5*(b.z*dot(p,p)+b.w)-dot(b.xy,p),b.z);
    }
    for(int k=0;k<=steps;k++){
        vec2 sum=vec2(0);
        int far=0;
        for(int i=0;i<4;i++){
            vec2 v=pair[i];
            if(v.x<0.){
                float t=sqrt(max(0.,1.+2.*v.x*v.y));
                return vec3(-2.*v.x/(1.+t),1./v.y,float(i));
            }
            if(v.x>pair[far].x) far=i;
            sum+=v;
        }
        vec2 next=2.*sum-3.*pair[far];
        if(next.y>500. || next.y<=0.) break;
        pair[far]=next;
    }
    return vec3(0.);
}

float mosaicDistance(vec3 p,int steps,float rise){
    if(p.z>rise+0.02) return p.z-rise;
    vec3 disk=diskAt(p.xy,steps);
    // The height vanishes at each tangency and slopes by at most 2.
    float h=min(rise,0.32*disk.y);
    float z=min(h,2.*max(0.,disk.x-min(0.004,0.09*disk.y)));
    return 0.44*(p.z-z);
}
