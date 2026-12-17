// A sphere samples solid angle. A quad samples area. Both densities
// are measured per steradian at the receiving point p.
struct SphereLight {
    vec3 center;
    float radius;
};

struct QuadLight {
    vec3 center;
    vec3 u;
    vec3 v;
};

// A room panel covers one whole face. Permuting the unit axis gives
// the two perpendicular half-edges, including for a non-cubic room.
QuadLight roomPanelLight(vec3 center, vec3 halfSize, vec3 outward){
    return QuadLight(center + halfSize*outward,
                     halfSize*abs(outward.yzx), halfSize*abs(outward.zxy));
}

// The part of the unit sphere covered by a light is a spherical cap.
// Its height is 1 - cos(angle) and its solid angle is 2*pi*height.
struct LightCone {
    vec3 axis;
    float height;
};

bool lightCone(SphereLight lamp, vec3 p, vec3 n, out LightCone cone){
    vec3 toLight = lamp.center - p;
    float radius = lamp.radius;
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

// Count the chosen cone even if rounding put the sample just past its rim.
float conePDF(LightCone cone, vec3 dir, bool picked){
    if(!picked && !insideCone(cone, dir)) return 0.;
    return 1. / (2.*PI*cone.height);
}

// A panel is unavailable when it has no projected area at p or
// every corner lies behind the receiving surface.
bool canAimAtQuad(QuadLight panel, vec3 p, vec3 n){
    vec3 delta = panel.center - p;
    float reach = abs(dot(n, panel.u)) + abs(dot(n, panel.v));
    return dot(n, delta) + reach > 0. && dot(delta, cross(panel.u, panel.v)) != 0.;
}

vec3 sampleQuad(QuadLight panel, vec3 p, vec2 randomPoint){
    vec2 uv = 2.*randomPoint - 1.;
    return normalize(panel.center - p + uv.x*panel.u + uv.y*panel.v);
}

// A uniform area sample has density distance² / projected area per steradian.
// Use the same footprint as quadTrace, even beyond the current ray cutoff.
float quadPDF(QuadLight panel, vec3 p, vec3 dir, bool picked){
    vec3 area = cross(panel.u, panel.v);
    float facing = dot(area, dir);
    if(facing == 0.) return 0.;
    vec3 delta = panel.center - p;
    float t = dot(area, delta)/facing;
    if(t <= 0.) return 0.;
    if(!picked && !quadContains(t*dir - delta, panel.u, panel.v, area)) return 0.;
    return t*t / (4.*abs(facing));
}
