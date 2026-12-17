// Three great circles of one sphere, in the coordinate planes.
float meridians(vec3 p, float r){
    p=abs(p);
    float h=min(p.x,min(p.y,p.z));
    return length(vec2(sqrt(max(0.,dot(p,p)-h*h))-r,h));
}

float neighboursDistance(vec3 p,float radius){
    p=abs(p);
    vec3 t=vec3(2,0,0);
    return min(meridians(p-t,radius),min(meridians(p-t.yxz,radius),meridians(p-t.yzx,radius)))-0.012;
}
float cellDistance(vec3 p){
    vec3 d=abs(p)-1.;
    return min(length(vec3(d.xy,max(d.z,0.))),min(length(vec3(d.yz,max(d.x,0.))),length(vec3(d.zx,max(d.y,0.)))))-0.018;
}
float seamsDistance(vec3 p,float radius){
    vec3 a=abs(p);
    float h=max(a.x,max(a.y,a.z));
    return length(vec2(sqrt(max(0.,dot(p,p)-h*h))-sqrt(radius*radius-1.),h-1.))-0.032;
}
