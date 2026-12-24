const float vaultMirror = 1.0/cos(PI/5.0);
const float pavement = 0.001;

// The {4, 4, 5} vault. In the folded square the joint sits
// directly above (0, 1). Put that joint at the hyperboloid origin.
vec3 vaultSquare(vec3 p){
    return vec3(0, 1, 0) + vaultMirror*vec3(-p.xy, p.z);
}

// x is the spatial part of a hyperboloid point. Its perpendicular
// component has length sinh(distance). Behind the joint use the joint.
float vaultRay(vec3 x, vec3 axis, float radius){
    if(radius == 0.0) return 1e6;
    vec3 u = normalize(axis);
    return asinh(length(x - max(dot(x, u), 0.0)*u)) - radius;
}

// The panel is the sector spanned by rays B and D. Its three
// bounding planes all go through the joint.
float vaultPanel(vec3 x, vec3 b, vec3 d, float thickness){
    if(thickness == 0.0) return 1e6;
    vec3 n = normalize(cross(b, d));
    float plane = asinh(abs(dot(x, n))) - thickness;
    float pastB = dot(x, normalize(cross(b, n)));
    float pastD = dot(x, normalize(cross(n, d)));
    return max(plane, asinh(max(pastB, pastD)));
}

struct VaultHit {
    float gap;
    int part;
};

void nearer(inout VaultHit hit, float gap, int part){
    if(gap < hit.gap) hit = VaultHit(gap, part);
}

VaultHit vaultMap(vec3 p, vec4 bars, float joint, float panel, float height, out float pane){
    pane = 1e6;
    VaultHit floorHit = VaultHit(p.z - pavement, 0);
    if(p.z <= pavement) return floorHit;
    vec3 q = vaultSquare(p);
    float parity;
    if(!coxeterSquareFold(q, vaultMirror, parity)) return floorHit;

    q = (q - vec3(0, 1, 0))/height;
    vec3 x = vec3(q.xy, 0.5*(dot(q, q) - 1.0))/q.z;

    vec3 a = vec3(-1, 0, 0);
    vec3 b = vec3(1, 1, 0);
    vec3 c = vec3(0, 0, -1);
    vec3 d = vec3(0, -2, 1);
    VaultHit hit = VaultHit(asinh(length(x)) - joint, 5);
    nearer(hit, vaultRay(x, a, bars.x), 1);
    nearer(hit, vaultRay(x, b, bars.y), 2);
    nearer(hit, vaultRay(x, c, bars.z), 3);
    nearer(hit, vaultRay(x, d, bars.w), 4);
    pane = hypHalfSpaceStep(p, vaultPanel(x, b, d, panel));

    hit.gap = hypHalfSpaceStep(p, hit.gap);
    if(hit.gap < floorHit.gap) return hit;
    return floorHit;
}

// The frame owns the shared wall. Keep the glass out of the struts
// and above the pavement so a transmitted ray has a definite medium.
void vaultDistance(vec3 p, vec4 bars, float joint, float panel, float height,
                   out float frame, out float glass){
    VaultHit hit = vaultMap(p, bars, joint, panel, height, glass);
    frame = 0.9*hit.gap;
    glass = max(0.9*glass, -frame);
}

// Only fold the mosaic at a floor hit.
vec3 vaultPaint(vec3 q, vec4 bars, float joint, float height){
    float unused;
    int part = vaultMap(q, bars, joint, 0.0, height, unused).part;
    if(part != 0) return vec3(float(part), 0, 0);
    return vec3(0, honeycombSquareInlay(vaultSquare(q).xy, 5.0).xy);
}
