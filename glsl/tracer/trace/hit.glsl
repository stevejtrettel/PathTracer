// The scene supplies a signed distance field (SDF) for each object.
// sdfAll fills gSDF once per lookup, in order from inner to outer.
// The first matching object wins when several share a boundary.

// Estimate the gradient in world space with four tetrahedral samples.
vec3 normalOf(int id, vec3 p){
    vec2 k = vec2(1., -1.) * 0.5773;
    return normalize(
        k.xyy * sdfOf(id, p + k.xyy*NORMAL_EPS) +
        k.yyx * sdfOf(id, p + k.yyx*NORMAL_EPS) +
        k.yxy * sdfOf(id, p + k.yxy*NORMAL_EPS) +
        k.xxx * sdfOf(id, p + k.xxx*NORMAL_EPS)
    );
}

Medium mediumOf(int id, vec3 p){
    if(id == ID_NONE){
#ifdef SCENE_AMBIENT_MEDIUM
        return ambientMedium();
#else
        return defaultMedium();
#endif
    }
    vec3 n = vec3(0.);
    return materialOf(id, p, n, true).medium;
}

int regionAt(vec3 p){
    sdfAll(p);
    for(int i = 0; i < N_OBJ; i++){
        if(gSDF[i] < 0.) return i;
    }
    return ID_NONE;
}

// Both lookups below use the distances sampled by readSurface.
int surfaceID(){
    for(int i = 0; i < N_OBJ; i++){
        if(abs(gSDF[i]) < HIT_TOLERANCE) return i;
    }
    return ID_NONE;
}

int otherRegion(int id){
    // A shared wall takes priority over any enclosing solid.
    if(!isSheet(id)){
        for(int i = id + 1; i < N_OBJ; i++){
            if(!isSheet(i) && abs(gSDF[i]) < HIT_TOLERANCE) return i;
        }
    }

    // Otherwise use the innermost enclosing solid, or open air.
    for(int i = 0; i < N_OBJ; i++){
        if(i != id && !isSheet(i) && gSDF[i] < -HIT_TOLERANCE) return i;
    }
    return ID_NONE;
}

void readSurface(inout Path path, vec3 p){
    sdfAll(p);
    int id = surfaceID();
    path.hit.objectID = id;
    if(id == ID_NONE) return;

    int other = otherRegion(id);
    vec3 n = normalOf(id, p);
    bool leaving = dot(path.ray.dir, n) > 0.;
    Material material = materialOf(id, p, n, !leaving);

    path.hit.surface = material.surface;
    path.hit.normal = leaving ? -n : n;

    // A sheet has no interior. The surrounding medium touches both faces.
    Medium around = mediumOf(other, p);
    if(isSheet(id)){
        path.hit.frontID = other;
        path.hit.front = around;
        path.hit.backID = other;
        path.hit.back = around;
    }
    else if(leaving){
        path.hit.frontID = id;
        path.hit.front = material.medium;
        path.hit.backID = other;
        path.hit.back = around;
    }
    else{
        path.hit.frontID = other;
        path.hit.front = around;
        path.hit.backID = id;
        path.hit.back = material.medium;
    }
}

// Read the material from the incoming side, then leave from the surface.
void landOnSurface(inout Path path, float dist, float backoff){
    vec3 nearSide = path.ray.pos + max(0., dist - backoff)*path.ray.dir;
    readSurface(path, nearSide);
    flow(path.ray, dist);
}

#ifdef SCENE_ENVIRONMENT
// Backdrops and lights are surfaces in the current medium. They have
// no volume to enter, and no SDF lookup or finite differences to do.
void landOnEnvironment(inout Path path, float dist, int id){
    flow(path.ray, dist);
    vec3 n;
    Surface surface = environmentSurface(id, path.ray.pos, n);
    if(dot(n, path.ray.dir) > 0.) n = -n;
    path.hit = Hit(id, surface, n, path.region, path.medium,
                   path.region, path.medium, false);
}
#endif
