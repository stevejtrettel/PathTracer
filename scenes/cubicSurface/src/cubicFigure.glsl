// A cubic surface, its 27 lines in three classes, and the ring where the
// surface leaves the ball it is cut to. Every piece needs the value and
// gradient of the cubic at the same point, so they are computed once.

// The cubic and its gradient, written out term by term. The coefficients
// C[] and the lines are declared in scene3d.glsl.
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

// The radius of the ball the figure is cut to, the scale of the surface
// inside it, and how softly the surface meets the cut.
const float CUBIC_BALL = 2.0;
const float CUBIC_ZOOM = 1.0;
const float CUBIC_BLEND = 0.05;

// p is in the figure's own coordinates, with the origin at the center of the ball.
void cubicFigureDistance(vec3 p, float shellDepth, float lineRadius, float ringRadius,
                         out float surface, out float pairs, out float conics,
                         out float exceptional, out float ring){
    float ball = length(p) - CUBIC_BALL;
    vec3 s = CUBIC_ZOOM*p;
    float val = cubicF(s);
    vec3 grad = cubicGrad(s)*CUBIC_ZOOM;

    // A first-order distance estimate to the surface, thickened into a shell
    // and then cut to the ball.
    float de = val/(length(grad) + 0.001);
    surface = smax(abs(de + shellDepth) - shellDepth, ball, CUBIC_BLEND);

    pairs = max(cubicPairDist(p, lineRadius), ball);
    conics = max(cubicConicDist(p, lineRadius), ball);
    exceptional = max(cubicExceptionalDist(p, lineRadius), ball);

    // The ring is a tube around the curve where the surface meets the sphere.
    // The gradient of the sphere is its radial direction.
    ring = opCurveTube(val, grad, ball, normalize(p), ringRadius);
}

// Everything is cut to the radius-2 ball except the ring, which straddles it.
// Radius 2.5 clears the tube.
float cubicFigureBound(vec3 p){
    return length(p) - 2.5;
}
