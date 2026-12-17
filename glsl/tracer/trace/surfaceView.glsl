// Surface views draw the first surface the camera ray meets.

// Focus peaking tints the surface by its distance from the sharp plane.
vec3 focusPreview(vec3 lit, vec3 pos){
    Camera camera = buildCamFromUniforms();
    vec3 point = toCameraFrame(camera.pose, pos);
    float error = focusError(camera.lens, point) / max(focusBand, 0.0002);
    vec3 gray = vec3(dot(lit, vec3(0.299, 0.587, 0.114)));

    if(error < 1.) return mix(gray, vec3(0.1, 1., 1.), 0.75);
    if(error < 2.5) return mix(gray, vec3(0.2, 1., 0.3), 0.55);
    if(error < 5.) return mix(gray, vec3(1., 0.9, 0.2), 0.38);
    return gray;
}

// Inspect the first surface, including the front of a mirror or glass.
vec3 surfaceView(int view, Path path, out float firstHit){
    Ray primaryRay = path.ray;
    stepForward(path, true);
    bool hit = path.keepGoing && !path.hit.isSky;
    firstHit = hit ? path.distance : 0.;

    bool claimed = hit && path.hit.objectID != ID_NONE;
    vec3 n = path.hit.normal;
    Surface surface = path.hit.surface;
    if(view == VIEW_NORMALS) return claimed ? n : vec3(0.);
    if(view == VIEW_ALBEDO) return claimed ? surfaceAlbedo(surface) : vec3(0.);

    if(path.hit.isSky) return getSky(primaryRay.dir);
    if(!claimed) return vec3(1., 0., 1.);   // unclaimed landing

    vec3 lit = surface.diffuse * (0.25 + 0.35*(0.5 + 0.5*n.y)
                                       + 0.55*clamp(0.5 + 0.5*dot(n, -primaryRay.dir), 0., 1.));
    if(view == VIEW_FOCUS) return focusPreview(lit, path.ray.pos);
    return lit;
}
