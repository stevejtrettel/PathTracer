// A diffuse bounce normally follows the cosine law. Half the time we
// try aiming it at a sphere light instead. We still trace just one ray.
const float AIM_PROB = 0.5;

// The scene supplies the lights.
int numLights();
void lightSphere(int i, out vec3 c, out float r);

struct DirectionSample {
    vec3 dir;
    float weight;
};

// The part of the unit sphere covered by a light is a spherical cap.
// Its height is 1 - cos(angle) and its solid angle is 2*pi*height.
struct LightCone {
    vec3 axis;
    float height;
};

bool lightCone(int i, vec3 p, vec3 n, out LightCone cone){
    vec3 center;
    float radius;
    lightSphere(i, center, radius);

    vec3 toLight = center - p;
    float dist = length(toLight);
    if(radius <= 0. || dist <= 1.001*radius) return false;

    cone.axis = toLight/dist;
    float sinMax = radius/dist;
    if(dot(cone.axis, n) <= -sinMax) return false;  // entirely below the surface

    // For distant lights, subtracting cosMax from 1 can round to zero.
    float cosMax = sqrt(1. - sinMax*sinMax);
    cone.height = sinMax*sinMax / (1. + cosMax);
    return cone.height > 0.;
}

// Uniform over the cap: uniform height and uniform azimuth.
vec3 sampleCone(LightCone cone, vec2 u){
    float h = u.x*cone.height;
    float cosT = 1. - h;
    float sinT = sqrt(h*(2. - h));
    float phi = 2.*PI*u.y;

    vec3 x, y;
    tangentFrame(cone.axis, x, y);
    return normalize(cosT*cone.axis + sinT*(cos(phi)*x + sin(phi)*y));
}

// For unit vectors, half the squared chord length is 1 - cos(angle).
// This also resolves cones too small for a dot product to distinguish.
bool insideCone(LightCone cone, vec3 dir){
    vec3 chord = dir - cone.axis;
    return dot(chord, chord) <= 2.*cone.height;
}

// Average over all choices of light. Overlapping cones each contribute.
// An unavailable light leaves us with the ordinary diffuse direction.
float lightPDF(vec3 p, vec3 n, vec3 dir, float diffusePDF, int picked){
    int count = numLights();
    float density = 0.;
    for(int i = 0; i < count; i++){
        LightCone cone;
        if(!lightCone(i, p, n, cone)){
            density += diffusePDF;
        }
        // The cone we sampled counts even if rounding put dir just past its rim.
        else if(i == picked || insideCone(cone, dir)){
            density += 1. / (2.*PI*cone.height);
        }
    }
    return density / float(count);
}

DirectionSample sampleDiffuse(vec3 p, vec3 n, vec3 diffuseDir){
    int count = numLights();
    if(!aimLights || count == 0) return DirectionSample(diffuseDir, 1.);

    vec3 dir = diffuseDir;
    int picked = -1;
    if(randomFloat() < AIM_PROB){
        picked = min(int(randomFloat()*float(count)), count - 1);
        LightCone cone;
        if(lightCone(picked, p, n, cone)) dir = sampleCone(cone, randomVec2());
    }

    // A light can straddle the horizon. Its lower part contributes nothing.
    float cosine = dot(dir, n);
    if(cosine <= 0.) return DirectionSample(dir, 0.);

    float diffusePDF = cosine / PI;
    float lightsPDF = lightPDF(p, n, dir, diffusePDF, picked);
    float samplingPDF = mix(diffusePDF, lightsPDF, AIM_PROB);
    return DirectionSample(dir, diffusePDF / samplingPDF);
}
