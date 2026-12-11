//-------------------------------------------------
// WHAT A RAY HIT
//
// a scene is a list of OBJECTS, each of which is one region of space.
// the scene's own code (generated from its scene.js) supplies:
//
//     const int N_OBJ;                                    how many
//     float gSDF[N_OBJ];                                  scratch, filled below
//     void  sdfAll( vec3 p );                             every object's sdf at p
//     float    sdfOf     ( int id, vec3 p );              one object's sdf at p
//     Material materialOf( int id, vec3 p, inout vec3 n, bool front );
//     bool     isSheet   ( int id );                      a surface with no inside
//
//     float sdf_Scene  ( vec3 p );        everything that is marched
//     float trace_Scene( Ray ray );       everything with an exact intersection
//
// and, only if some object scatters light inside it,
//
//     bool insideOf( int id, vec3 p );    is p inside region `id`?
//
// this file works out, at a hit, which object we are on and what is on the
// other side of its surface. the normal of an object and the medium inside
// it are worked out here too, from its sdf and its material.
//-------------------------------------------------


//-------------------------------------------------
// The normal of an object
//-------------------------------------------------
// the gradient of the object's own signed sdf, from four taps. the sdf is a
// function of a world point, so a rotation or a scale inside it needs no
// correction: the chain rule carries it.

const float NRM_E = 0.0002;

vec3 normalOf( int id, vec3 p ){
    vec2 k = vec2(1.0,-1.0)*0.5773;
    return normalize( k.xyy*sdfOf(id, p + k.xyy*NRM_E) + k.yyx*sdfOf(id, p + k.yyx*NRM_E)
                    + k.yxy*sdfOf(id, p + k.yxy*NRM_E) + k.xxx*sdfOf(id, p + k.xxx*NRM_E) );
}


//-------------------------------------------------
// The medium inside an object
//-------------------------------------------------
// the interior of its material. ID_NONE is open air (which a scene may fill
// with fog: ambient.glsl).

Medium mediumOf( int id, vec3 p ){
    if(id == ID_NONE){
#ifdef SCENE_AMBIENT_MEDIUM
        return ambientMedium();
#else
        return defaultMedium();
#endif
    }
    vec3 n = vec3(0.);
    return materialOf(id, p, n, true).interior;
}


//-------------------------------------------------
// Which object contains a point
//-------------------------------------------------
// objects are listed inner to outer, so the first one containing the point
// is the innermost. ID_NONE means open air.

int regionAt( vec3 p ){
    sdfAll(p);
    for(int i = 0; i < N_OBJ; i++){
        if(gSDF[i] < 0.){ return i; }
    }
    return ID_NONE;
}


//-------------------------------------------------
// Reading off what we hit
//-------------------------------------------------
// the marcher gives us a point, not an object. so we ask the sdfs:
//
//   the object we are ON         its sdf is zero here
//   the object on the OTHER SIDE another sdf that is zero here (a shared wall),
//                                else the innermost object containing the point,
//                                else air

void setData_Scene(inout Path path){

    vec3 p = path.ray.pos;
    sdfAll(p);

    //---- (a) whose boundary are we standing on? -------------------------
    int hit = ID_NONE;
    for(int i = 0; i < N_OBJ; i++){
        if(abs(gSDF[i]) < AT_THRESH){
            hit = i;
            break;
        }
    }

    //no object claims this point: pass straight through, unchanged
    if(hit == ID_NONE){
        path.dat.hit     = ID_NONE;
        path.dat.frontID = path.region;
        path.dat.backID  = path.region;
        path.dat.front   = path.medium;
        path.dat.back    = path.medium;
        path.dat.render  = false;
        path.dat.normal  = -path.ray.dir;
        return;
    }

    //---- (b) what is on the other side? ---------------------------------
    //(a sheet has no inside, so it is never the other side)
    int other = ID_NONE;
    if(!isSheet(hit)){
        //a second surface at this same point: a shared wall
        for(int i = hit+1; i < N_OBJ; i++){
            if(!isSheet(i) && abs(gSDF[i]) < AT_THRESH){
                other = i;
                break;
            }
        }
    }
    if(other == ID_NONE){
        for(int i = 0; i < N_OBJ; i++){
            if(i != hit && !isSheet(i) && gSDF[i] < -AT_THRESH){
                other = i;
                break;
            }
        }
    }

    //---- (c) the normal, and which way we cross ---------------------------
    //the normal of the object we are on
    vec3 n = normalOf(hit, p);

    //the normal points out of the object, so a ray going with it is leaving
    bool leaving = dot(path.ray.dir, n) > 0.;
    bool front   = !leaving;

    //---- (d) fill in the data -------------------------------------------
    //the object we are on gives the Surface and one of the two media;
    //the other object gives only its medium
    Material m = materialOf(hit, p, n, front);

    path.dat.hit    = hit;
    path.dat.surf   = m.surf;
    path.dat.render = true;

    path.dat.normal = leaving ? -n : n;

    if(isSheet(hit)){
        //a sheet has the same medium on both sides: whatever contains it
        Medium around = mediumOf(other, p);
        path.dat.frontID = other;
        path.dat.front = around;
        path.dat.backID  = other;
        path.dat.back  = around;
    }
    else if(leaving){                   //we are inside `hit`, heading out
        path.dat.frontID = hit;
        path.dat.front = m.interior;
        path.dat.backID  = other;
        path.dat.back  = mediumOf(other, p);
    }
    else{                               //we are outside `hit`, heading in
        path.dat.frontID = other;
        path.dat.front = mediumOf(other, p);
        path.dat.backID  = hit;
        path.dat.back  = m.interior;
    }
}
