// A thin-lens camera. One image sample becomes one world ray in three steps:
//     filmPoint  pixel (plus jitter) to a point on the image
//     lensRay    image point to a ray in the camera frame
//     toWorld    camera frame to world
// The camera frame has the lens center at the origin, looking down -z, x right,
// y up. An image point has x in [-1, 1] across the width and y in
// [-1/aspect, 1/aspect] (square pixels). With aperture = 0 every ray leaves
// the origin (pinhole). With aperture > 0 rays start on the aperture disc and
// converge on the flat focus plane z = -focus.

struct Film {
    vec2  resolution;   // in pixels
};

struct Lens {
    float fov;          // degrees across the image width
    float aperture;     // radius of the lens opening, world units (0 = pinhole / all sharp)
    float focus;        // distance to the plane z = -focus that is sharp
};

struct Pose {
    vec3 position;      // world position of the lens center
    mat3 facing;        // columns: the camera's right, up and back, in world coordinates
};

struct Camera {
    Film film;
    Lens lens;
    Pose pose;
};

// The camera the settings describe. The focus distance is kept off 0,
// where a ray would be aimed at its own starting point.
Camera buildCamFromUniforms(){
    return Camera(
        Film(resolution),
        Lens(fov, aperture, max(focusDistance, 1e-4)),
        Pose(location, facing)
    );
}

//--- film: pixel (plus jitter, in pixels) to image point -------------------------

vec2 filmPoint(Film film, vec2 pixel, vec2 jitter){
    pixel += jitter;
    vec2 point = (pixel/film.resolution)*2.0 - 1.0;
    point.y /= film.resolution.x/film.resolution.y;   // square pixels
    return point;
}

//--- lens: image point to ray in the camera frame -----------------------------

// A point on the lens opening from a sample in [0,1)^2, uniform over the disc
// of radius `aperture`.
vec2 apertureDisc(Lens lens, vec2 u){
    float theta  = 2.*PI*u.x;
    float radius = lens.aperture*sqrt(u.y);
    return radius*vec2(cos(theta), sin(theta));
}

// The straight-through ray meets the focus plane z = -focus. Each sample starts
// on the aperture disc and aims at that point on the plane.
Ray lensRay(Lens lens, vec2 point, vec2 u){
    vec3 direction = normalize(vec3(point, -1./tan(radians(lens.fov*0.5))));
    vec3 target = direction * (lens.focus / -direction.z);
    vec3 origin = vec3(apertureDisc(lens, u), 0.);
    return Ray(origin, normalize(target - origin));
}

// How far a point (in the camera frame) is from the focus plane, in world units.
// The focus-peaking view colors by this.
float focusError(Lens lens, vec3 point){
    return abs(-point.z - lens.focus);
}

//--- pose: the camera frame into the world, and back ---------------------------

Ray toWorld(Pose pose, Ray ray){
    return Ray(pose.facing*ray.pos + pose.position, pose.facing*ray.dir);
}

// The facing matrix is a rotation, so its inverse is its transpose (applied by v*M).
vec3 toCameraFrame(Pose pose, vec3 point){
    return (point - pose.position)*pose.facing;
}

//--- camera: film, lens and pose in a row ------------------------------------

Ray cameraRay(Camera cam, vec2 pixel){
    vec2 point = filmPoint(cam.film, pixel, randomVec2() - 0.5);
    Ray  ray   = lensRay(cam.lens, point, randomVec2());
    return toWorld(cam.pose, ray);
}
