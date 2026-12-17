// Intersection of two adjacent small mirrors, in the plane x=y.
float adjacentCircle(vec3 p){
    vec2 uv=vec2(p.x-p.y,p.x+p.y-.5)*.7071067812;
    return length(vec2(uv.x,length(vec2(uv.y,p.z))-.3535533906));
}
float mirrorRingsDistance(vec3 p,float radius){
    vec3 a=abs(p);
    float h=max(a.x,max(a.y,a.z));
    float r=radius*radius;
    float mainRing=length(vec2(h-r,sqrt(max(dot(p,p)-h*h,0.))-sqrt(r*(1.-r))));
    float innerRing=min(adjacentCircle(a),min(adjacentCircle(a.yzx),adjacentCircle(a.zxy)));
    return min(mainRing-.009,innerRing-.005);
}
float mirrorGlassDistance(vec3 p,float radius){
    float d=abs(length(p)-radius);
    for(int i=0;i<3;i++){
        d=min(d,abs(length(vec3(abs(p.x)-.5,p.yz))-.5));
        p=p.yzx;
    }
    return max(d-.003,-mirrorRingsDistance(p,radius)+.00015);
}
