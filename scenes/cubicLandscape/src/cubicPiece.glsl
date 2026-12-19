// The cubic surface with its 27 lines, and the plane diagram those lines come
// from. The coefficients, lines, points and conics are declared in scene3d.glsl
// and scene2d.glsl.

// The cubic and its gradient, written out term by term.
float cubicF(vec3 p){
    float x = p.x, y = p.y, z = p.z;
    float x2 = x*x, y2 = y*y, z2 = z*z;

    return C[0]*x2*x   + C[1]*x2*y   + C[2]*x2*z   + C[3]*x2
         + C[4]*x*y2   + C[5]*x*y*z  + C[6]*x*y    + C[7]*x*z2
         + C[8]*x*z    + C[9]*x
         + C[10]*y2*y  + C[11]*y2*z  + C[12]*y2    + C[13]*y*z2
         + C[14]*y*z   + C[15]*y
         + C[16]*z2*z  + C[17]*z2    + C[18]*z     + C[19];
}

vec3 cubicGrad(vec3 p){
    float x = p.x, y = p.y, z = p.z;
    float x2 = x*x, y2 = y*y, z2 = z*z;

    float dx = 3.0*C[0]*x2   + 2.0*C[1]*x*y   + 2.0*C[2]*x*z + 2.0*C[3]*x
             +     C[4]*y2   +     C[5]*y*z   +     C[6]*y   +     C[7]*z2
             +     C[8]*z    +     C[9];

    float dy =     C[1]*x2   + 2.0*C[4]*x*y   +     C[5]*x*z +     C[6]*x
             + 3.0*C[10]*y2  + 2.0*C[11]*y*z  + 2.0*C[12]*y  +     C[13]*z2
             +     C[14]*z   +     C[15];

    float dz =     C[2]*x2   +     C[5]*x*y   + 2.0*C[7]*x*z +     C[8]*x
             +     C[11]*y2  + 2.0*C[13]*y*z  +     C[14]*y
             + 3.0*C[16]*z2  + 2.0*C[17]*z    +     C[18];

    return vec3(dx, dy, dz);
}

// The nearest line of each class, as a tube of radius r.
float cubicPairDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){
        d = min(d, lineDistance(p, PAIR_LINES[i].point, PAIR_LINES[i].dir, r));
    }
    return d;
}

float cubicConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        d = min(d, lineDistance(p, CONIC_LINES[i].point, CONIC_LINES[i].dir, r));
    }
    return d;
}

float cubicExceptionalDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        d = min(d, lineDistance(p, EXCEPTIONAL_LINES[i].point, EXCEPTIONAL_LINES[i].dir, r));
    }
    return d;
}

// The figure is cut to a ball, and the surface blends softly into the cut.
const float CUBIC_BALL = 3.0;
// The surface is a shell of this depth, grown inward.
const float CUBIC_SHELL = 0.03;
const float CUBIC_BLEND = 0.05;
const float CUBIC_LINE = 0.03;
const float CUBIC_RING = 0.05;

// p is in the figure's own coordinates, with the origin at the center of the ball.
void cubicFigureDistance(vec3 p, out float surface, out float pairs, out float conics,
                         out float exceptional, out float ring){
    float ball = length(p) - CUBIC_BALL;
    float val = cubicF(p);
    vec3 grad = cubicGrad(p);

    // A first-order distance estimate to the surface, thickened into a shell.
    float de = val/(length(grad) + 0.001);
    surface = smax(abs(de + CUBIC_SHELL) - CUBIC_SHELL, ball, CUBIC_BLEND);

    pairs = max(cubicPairDist(p, CUBIC_LINE), ball);
    conics = max(cubicConicDist(p, CUBIC_LINE), ball);
    exceptional = max(cubicExceptionalDist(p, CUBIC_LINE), ball);

    // The ring is a tube around the curve where the surface meets the sphere.
    ring = opCurveTube(val, grad, ball, normalize(p), CUBIC_RING);
}

// A ball about the center. Radius 3.1 clears the ring, which straddles the radius-3 ball.
float cubicFigureBound(vec3 p){
    return length(p) - 3.1;
}

float plateConicVal(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return c.c0*x*x + c.c1*x*z + c.c2*x + c.c3*z*z + c.c4*z + c.c5;
}

// The conic does not involve y, so the y component of its gradient is 0.
vec3 plateConicGrad(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return vec3(2.0*c.c0*x + c.c1*z + c.c2, 0.0, c.c1*x + 2.0*c.c3*z + c.c4);
}

// The rectangular column the diagram is cut to, infinite in y.
float plateRegion(vec3 p, vec2 halfFace){
    vec2 d = abs(p.xz) - halfFace;
    return max(d.x, d.y);
}

// The plate's 15 lines lie flat in y = 0, so an ordinary 3D line does the job.
float plateLineDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){
        Line2D l = PLANE_LINES[i];
        d = min(d, lineDistance(p, vec3(l.point.x, 0.0, l.point.y),
                                   vec3(l.dir.x, 0.0, l.dir.y), r));
    }
    return d;
}

// Each conic is a tube around the curve where Q = 0 meets y = 0.
float plateConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        Conic2D c = PLANE_CONICS[i];
        d = min(d, opCurveTube(plateConicVal(p.xz, c), plateConicGrad(p.xz, c),
                               p.y, vec3(0.0, 1.0, 0.0), r));
    }
    return d;
}

// The six points, as checkers standing on the plate.
float plateCheckerDist(vec3 p, float r, float halfH, float rnd, float yOff){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        vec3 c = p - vec3(POINTS[i].x, yOff, POINTS[i].y);
        d = min(d, cylinderDistance(c, r, halfH, rnd));
    }
    return d;
}

// The half-extents of the plate's face, its half-thickness and the rounding of its edges.
const vec2 PLATE_HALF = vec2(2.5, 1.8);
const float PLATE_THICK = 0.05;
const float PLATE_ROUND = 0.02;
// The curves lie on the front face of the plate and the checkers stand off it.
const float PLATE_TOP = 0.06;
const float PLATE_CURVE = 0.02;
const float CHECK_R = 0.06;
const float CHECK_HALF = 0.02;
const float CHECK_ROUND = 0.008;
const float CHECK_Y = 0.07;

// The diagram is drawn in the xz plane and the plate stands upright, with its
// face toward -z. This takes a point of the standing plate to the flat drawing.
vec3 plateLayFlat(vec3 p){
    return vec3(p.x, -p.z, p.y);
}

// p is in the standing plate's coordinates, with the origin at its center.
void blowUpDiagramDistance(vec3 p, out float plate, out float checkers,
                           out float lines, out float conics){
    p = plateLayFlat(p);
    float region = plateRegion(p, PLATE_HALF);

    // Subtracting the rounding inflates the slab beyond its half-extents.
    plate = boxDistance(p, vec3(PLATE_HALF.x, PLATE_THICK, PLATE_HALF.y)) - PLATE_ROUND;

    checkers = plateCheckerDist(p, CHECK_R, CHECK_HALF, CHECK_ROUND, CHECK_Y);

    vec3 top = p - vec3(0.0, PLATE_TOP, 0.0);
    lines = max(plateLineDist(top, PLATE_CURVE), region);
    conics = max(plateConicDist(top, PLATE_CURVE), region);
}

// A box over the slab, the curves on its face and the checkers standing above it.
float blowUpDiagramBound(vec3 p){
    return boxDistance(p, vec3(2.52, 1.82, 0.15));
}
