

vec3 ORIGIN=vec3(0,0,0);

//-------------------------------------------------
//The VECTOR Struct
//-------------------------------------------------


//tangent vector
struct Vector{
    vec3 pos;//point in the space
    vec3 dir; //tangent vector,
};

Vector randomVector(vec3 pos){
    return Vector(pos,randomUnitVec3());
}

//--basic geometry free operations

Vector add(Vector v, Vector w){
    //this only makes sense if v and w are based at the same point
    return Vector(v.pos, v.dir+w.dir);
}

Vector negate(Vector v){
    return Vector(v.pos,-v.dir);
}

Vector sub(Vector v, Vector w){
    return add(v,negate(w));
}

// scalar multiplication of a tangent vector (return a * v)
Vector multiplyScalar(float a,Vector v) {
    return Vector(v.pos, a * v.dir);
}


Vector rotateByFacing(Vector v, mat3 facing){
    return Vector(v.pos,facing*v.dir);
}



//overload of the usual mix command for vector directions
//assumes same starting point, interpolates directions
Vector mix(Vector v, Vector w, float x){
    vec3 dir=mix(v.dir,w.dir,x);
    return Vector(v.pos,dir);
}



void nudge(inout Vector v, vec3 dir,float amt){
    v.pos+=dir*amt;
}

//overload to nudge along a tangent vector
void nudge(inout Vector v, Vector offset,float amt){
    nudge(v,offset.dir,amt);
}









//-------------------------------------------------
//THE LOCAL GEOMETRY OF THE SPACE
//-------------------------------------------------


//riemannian metric
float vDot(Vector v, Vector w){
    return dot(v.dir,w.dir);
}


float vNorm(Vector v){
    return sqrt(vDot(v,v));
}

Vector vNormalize(Vector v){
    float length=vNorm(v);
    return multiplyScalar(1./length,v);
}


float cosAng(Vector v, Vector w){
    return vDot(vNormalize(v),vNormalize(w));
}




//-------------------------------------------------
//The GEODESIC FLOW
//-------------------------------------------------


//actually flowing along a geodesic
void flow(inout Vector tv, float t){
    //flow distance t in direction tv
    tv.pos += t*tv.dir;
}
