float sphericalChamberDistance(vec3 p,float radius){
    vec3 a=abs(p);
    float h=max(a.x,max(a.y,a.z));
    return max(length(p)-radius,.5-sqrt(max(0.,dot(p,p)-h+.25)));
}
