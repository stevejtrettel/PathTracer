//----------------------------------------------------------------------------
// cubicFigure: a cubic surface, its 27 lines in their three classes, and the
// ring where the surface leaves the ball it is cut to. Five regions from one
// call: every piece needs the same value and gradient of the cubic at the
// same point, so they are worked out once.
//
// The coefficients C[] and the lines come from scene3d.glsl, which is pasted
// in before this file.
//----------------------------------------------------------------------------


//the cubic and its gradient, written out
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

//nearest of a line class, already tubed (lineDistance is primitives/line.glsl)
float cubicPairDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){ d = min(d, lineDistance(p, PAIR_LINES[i].point, PAIR_LINES[i].dir, r)); }
    return d;
}
float cubicConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){ d = min(d, lineDistance(p, CONIC_LINES[i].point, CONIC_LINES[i].dir, r)); }
    return d;
}
float cubicExceptionalDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){ d = min(d, lineDistance(p, EXCEPTIONAL_LINES[i].point, EXCEPTIONAL_LINES[i].dir, r)); }
    return d;
}


const float CUBIC_BALL   = 2.0;    //the sphere the whole figure is cut to
const float CUBIC_ZOOM   = 1.0;    //the surface's internal scale
const float CUBIC_BLEND  = 0.05;   //how softly the surface meets the cut


// p is in the figure's own coordinates, with the origin at the centre of the ball
void cubicFigureDistance(vec3 p, float shellDepth, float lineRadius, float ringRadius,
                         out float surface, out float pairs, out float conics,
                         out float exceptional, out float ring){
    float ball = length(p) - CUBIC_BALL;
    vec3  s    = CUBIC_ZOOM*p;
    float val  = cubicF(s);
    vec3  grad = cubicGrad(s)*CUBIC_ZOOM;

    //the surface: a first-order distance estimate to {cubic = 0},
    //thickened into a shell, then cut to the ball
    float de = val/(length(grad) + 0.001);
    surface  = smax(abs(de + shellDepth) - shellDepth, ball, CUBIC_BLEND);

    //the 27 lines, by class, each cut to the same ball
    pairs       = max(cubicPairDist(p, lineRadius), ball);
    conics      = max(cubicConicDist(p, lineRadius), ball);
    exceptional = max(cubicExceptionalDist(p, lineRadius), ball);

    //the ring where the surface leaves the ball: a tube around the
    //curve {cubic = 0} ∩ {ball = 0}. The sphere's gradient is just
    //its radial direction (ops/curve.glsl).
    ring = opCurveTube(val, grad, ball, normalize(p), ringRadius);
}


// everything is cut to the radius-2 ball except the ring, which straddles it.
// 2.5 clears the tube with room to spare.
float cubicFigureBound(vec3 p){
    return length(p) - 2.5;
}
