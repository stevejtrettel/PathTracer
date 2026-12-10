//----------------------------------------------------------------------------
// The two halves of the piece, each several regions from one call:
//
//   cubicFigure     the cubic surface, its 27 lines in three classes, and
//                   the ring where it leaves the ball it is cut to
//   blowUpDiagram   the plane picture those lines come from, on a glass
//                   plate: six points, 15 lines, 6 conics
//
// The coefficients, lines, points and conics come from scene3d.glsl and
// scene2d.glsl, which are pasted in before this file.
//----------------------------------------------------------------------------


//--- the surface half -------------------------------------------------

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


const float CUBIC_BALL  = 2.0;
const float CUBIC_ZOOM  = 1.0;
const float CUBIC_SHELL = 0.01;   //inward shell depth
const float CUBIC_BLEND = 0.05;
const float CUBIC_LINE  = 0.02;
const float CUBIC_RING  = 0.05;


// p is in the figure's own coordinates, with the origin at the centre of the ball
void cubicFigureDistance(vec3 p, out float surface, out float pairs, out float conics,
                         out float exceptional, out float ring){
    float ball = length(p) - CUBIC_BALL;
    vec3  s    = CUBIC_ZOOM*p;
    float val  = cubicF(s);
    vec3  grad = cubicGrad(s)*CUBIC_ZOOM;

    float de = val/(length(grad) + 0.001);
    surface  = smax(abs(de + CUBIC_SHELL) - CUBIC_SHELL, ball, CUBIC_BLEND);

    pairs       = max(cubicPairDist(p, CUBIC_LINE), ball);
    conics      = max(cubicConicDist(p, CUBIC_LINE), ball);
    exceptional = max(cubicExceptionalDist(p, CUBIC_LINE), ball);

    ring = opCurveTube(val, grad, ball, normalize(p), CUBIC_RING);
}


// a ball about the centre. 2.6 clears the ring, which straddles the radius-2 ball.
float cubicFigureBound(vec3 p){
    return length(p) - 2.6;
}


//--- the plate half ---------------------------------------------------

float plateConicVal(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return c.c0*x*x + c.c1*x*z + c.c2*x + c.c3*z*z + c.c4*z + c.c5;
}
//no y dependence, so the y component of the gradient is 0 — which makes
//opCurveTube's projection a no-op and reduces it to the original's
//sqrt(dConic^2 + y^2)
vec3 plateConicGrad(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return vec3(2.0*c.c0*x + c.c1*z + c.c2, 0.0, c.c1*x + 2.0*c.c3*z + c.c4);
}

float plateRegion(vec3 p, float halfWidth){
    vec2 d = abs(p.xz) - vec2(halfWidth);
    return max(d.x, d.y);
}

//the plate's 15 lines lie flat in y = 0, so an ordinary 3D line does the job
float plateLineDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){
        Line2D l = PLANE_LINES[i];
        d = min(d, lineDistance(p, vec3(l.point.x, 0.0, l.point.y),
                                   vec3(l.dir.x,   0.0, l.dir.y), r));
    }
    return d;
}

//each conic as a tube around {Q = 0} intersect {y = 0}
float plateConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        Conic2D c = PLANE_CONICS[i];
        d = min(d, opCurveTube(plateConicVal(p.xz, c), plateConicGrad(p.xz, c),
                               p.y, vec3(0.0, 1.0, 0.0), r));
    }
    return d;
}

//cylinderDistance adds its fillet to the HEIGHT (primitives/cylinder.glsl),
//so the height argument is the true half-height minus the rounding
float plateCheckerDist(vec3 p, float r, float halfH, float rnd, float yOff){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        vec3 c = p - vec3(POINTS[i].x, yOff, POINTS[i].y);
        d = min(d, cylinderDistance(c, r, halfH - rnd, rnd));
    }
    return d;
}


const float PLATE_HALF  = 1.2;
const float PLATE_THICK = 0.05;
const float PLATE_ROUND = 0.02;
const float PLATE_TOP   = 0.05;
const float PLATE_CURVE = 0.02;
const float CHECK_R     = 0.06;
const float CHECK_HALF  = 0.02;
const float CHECK_ROUND = 0.008;
const float CHECK_Y     = 0.07;


// p is in the plate's own coordinates, with the origin at its centre
void blowUpDiagramDistance(vec3 p, out float plate, out float checkers, out float lines, out float conics){
    float region = plateRegion(p, PLATE_HALF);

    //the old Box subtracted its rounding from the distance, so the
    //fillet INFLATES the extents
    plate = boxDistance(p, vec3(PLATE_HALF, PLATE_THICK, PLATE_HALF)) - PLATE_ROUND;

    checkers = plateCheckerDist(p, CHECK_R, CHECK_HALF, CHECK_ROUND, CHECK_Y);

    vec3 top = p - vec3(0.0, PLATE_TOP, 0.0);
    lines  = max(plateLineDist(top,  PLATE_CURVE), region);
    conics = max(plateConicDist(top, PLATE_CURVE), region);
}


// a box over the slab, the curves on its face and the checkers standing above it
float blowUpDiagramBound(vec3 p){
    return boxDistance(p, vec3(1.2, 0.15, 1.2));
}
