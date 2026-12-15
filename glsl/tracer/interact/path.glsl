// A hit describes the boundary between two media. Front always means
// the side we came from, even when we're leaving a solid.

const int ID_NONE = -1;

struct Hit{
    int objectID;   // ID_NONE if no surface claimed the landing
    Surface surface;
    vec3 normal;    // points back toward the incoming ray

    int frontID;    // reflection stays on this side
    Medium front;
    int backID;     // transmission crosses to this side
    Medium back;

    bool isSky;
};

float iorRatio(Hit hit){
    return iorAt(hit.front.ior) / iorAt(hit.back.ior);
}

// After stepForward, check keepGoing first, then hit.isSky.
// Only a landing claimed by an object has a surface, normal and two sides.
struct Path{
    Ray ray;
    vec3 radiance;   // light collected so far
    vec3 throughput; // weight applied to light we find farther along the path

    Medium medium;
    int region;     // object containing the ray, or ID_NONE for open air

    float distance;
    Hit hit;
    bool keepGoing;     // a path can end mid-flight, before it reaches a surface
    bool useRoulette;   // traceSurface disables roulette to follow mirrors and glass
};

// A walk needs a solid boundary. Open air can scatter too, through fog.
bool inScatteringMedium(Path path){
    return path.region != ID_NONE && path.medium.meanFreePath > 0.;
}

// Start in clear air. The camera may be inside a different medium.
Path initializePath(Ray ray){
    Path path;
    path.ray = ray;
    path.radiance = vec3(0.);
    path.throughput = vec3(1.);
    path.medium = defaultMedium();
    path.region = ID_NONE;
    path.distance = 0.;
    path.hit = Hit(ID_NONE, defaultSurface(), vec3(0.),
                   ID_NONE, defaultMedium(), ID_NONE, defaultMedium(), false);
    path.keepGoing = true;
    path.useRoulette = true;
    return path;
}
