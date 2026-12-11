//-------------------------------------------------
// THE CAMERA  (Thin Lens)
//
// A camera turns one image sample into one ray in the world, in three steps:
//
//     Film   the image            filmPoint   pixel (+ jitter) -> a point on the image
//     Lens   thin lens            lensRay     image point -> a ray in the CAMERA FRAME
//     Pose   where the camera is  toWorld     camera frame -> world
//
// The camera frame has the lens centre at the origin, looking down -z, x right,
// y up. An image point is x in [-1, 1] across the width and y in [-1/aspect,
// 1/aspect] (square pixels). With aperture = 0 every ray leaves the origin
// (pinhole); with aperture > 0 rays start on the aperture disc and converge on
// the flat focus plane z = -focus.
//-------------------------------------------------


//LEGACY GLOBAL CAMERA OFFSET
//every ray origin is shifted by this before applying location/facing.
//all saved settings.js camera positions were authored with this baked in,
//so removing it would re-frame every existing scene.
const vec3 CAMERA_OFFSET = vec3(-2., 0., 6.);


struct Film {
    vec2  resolution;   //in pixels
};

struct Lens {
    float fov;          //degrees across the image width
    float aperture;     //radius of the lens opening, world units (0 = pinhole / all sharp)
    float focus;        //distance to the plane z = -focus that is sharp
};

struct Pose {
    vec3 position;      //world position of the lens centre (location + CAMERA_OFFSET)
    mat3 facing;        //columns: the camera's right, up and back, in world coordinates
};

struct Camera {
    Film film;
    Lens lens;
    Pose pose;
};


//the camera the settings describe. the focus distance is kept off 0,
//where a ray would be aimed at its own starting point
Camera buildCamFromUniforms(){
    return Camera(
        Film(iResolution),
        Lens(fov, aperture, max(focalLength, 1e-4)),
        Pose(location + CAMERA_OFFSET, facing)
    );
}


//-------------------------------------------------
// FILM — pixel (+ jitter, in pixels) -> image point
//-------------------------------------------------

vec2 filmPoint(Film film, vec2 pixel, vec2 jitter){
    pixel += jitter;
    vec2 point = (pixel/film.resolution)*2.0 - 1.0;
    point.y /= film.resolution.x/film.resolution.y;   //square pixels
    return point;
}


//-------------------------------------------------
// LENS — thin lens: image point -> ray in the camera frame
//-------------------------------------------------

//a point on the lens opening from a sample in [0,1)^2: uniform over the disc
//of radius `aperture`
vec2 apertureDisc(Lens lens, vec2 u){
    float theta  = 2.*PI*u.x;
    float radius = lens.aperture*sqrt(u.y);
    return radius*vec2(cos(theta), sin(theta));
}

//straight-through ray meets the focus plane z = -focus; each sample starts on
//the aperture disc and aims at that point on the plane
Ray lensRay(Lens lens, vec2 point, vec2 u){
    vec3 d      = normalize(vec3(point, -1./tan(radians(lens.fov*0.5))));
    vec3 target = d*(lens.focus/(-d.z));
    vec3 origin = vec3(apertureDisc(lens, u), 0.);
    return Ray(origin, normalize(target - origin));
}

//how far a point (in the camera frame) is from the focus plane, in world units.
//The focus-peaking view colours by this.
float focusError(Lens lens, vec3 point){
    return abs(-point.z - lens.focus);
}


//-------------------------------------------------
// POSE — the camera frame into the world, and back
//-------------------------------------------------

Ray toWorld(Pose pose, Ray ray){
    return Ray(pose.facing*ray.pos + pose.position, pose.facing*ray.dir);
}

//facing is a rotation, so its inverse is its transpose (applied by v*M)
vec3 toCameraFrame(Pose pose, vec3 point){
    return (point - pose.position)*pose.facing;
}


//-------------------------------------------------
// THE CAMERA — film, lens, pose in a row
//-------------------------------------------------

Ray cameraRay(Camera cam, vec2 pixel){
    vec2 point = filmPoint(cam.film, pixel, randomVec2() - 0.5);
    Ray  ray   = lensRay(cam.lens, point, randomVec2());
    return toWorld(cam.pose, ray);
}
