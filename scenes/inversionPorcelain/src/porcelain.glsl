// Same ten cube folds as the archived Apollonian orbit. Give the
// three axes circular cross sections and set a nonzero level before
// marching. The magnification gives a local estimate, not a global SDF.
float laceDistance(vec3 p,float r2,float width){
    float scale=1.;
    opInvert(p,scale,4.);
    p+=1.;
    apollonianOrbit(p,scale,r2,0.);
    vec3 a=p*p;
    float radial=sqrt(min(a.x+a.y,min(a.x+a.z,a.y+a.z)));
    return 0.21*(radial/scale-width);
}
float laceBound(vec3 p){return length(p)-6.;}
