float tangentRegionDistance(vec3 p,float cut){
    float h=max(abs(p.x),max(abs(p.y),abs(p.z)));
    float r=sqrt(.5);
    float balls=r-sqrt(max(0.,dot(p,p)-2.*h+1.));
    float annulus=abs(length(p)-1.)-r;
    return max(max(annulus,balls),p.z-cut);
}
