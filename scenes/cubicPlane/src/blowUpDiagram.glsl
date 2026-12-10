//----------------------------------------------------------------------------
// blowUpDiagram: a glass plate carrying the plane picture behind the 27
// lines: six points as checkers, the 15 lines through pairs of them, and the
// 6 conics through five of the six. Four regions from one call.
//
// The points, lines and conics come from scene2d.glsl, which is pasted in
// before this file.
//----------------------------------------------------------------------------


//the conic Q(x,z), and its gradient lifted to 3D. Q does not involve y, so
//the y component of the gradient is 0 — which is exactly what makes
//opCurveTube's projection step a no-op here and the maths reduce to the
//original's sqrt(dConic^2 + y^2).
float plateConicVal(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return c.c0*x*x + c.c1*x*z + c.c2*x + c.c3*z*z + c.c4*z + c.c5;
}
vec3 plateConicGrad(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return vec3(2.0*c.c0*x + c.c1*z + c.c2,
                0.0,
                c.c1*x + 2.0*c.c3*z + c.c4);
}

//the square column the diagram is cut to (infinite in y: the tubes are thin
//around y = 0 anyway, and the plate itself is a box)
float plateRegion(vec3 p, float halfWidth){
    vec2 d = abs(p.xz) - vec2(halfWidth);
    return max(d.x, d.y);
}

//nearest of the 15 lines through pairs of the six points, tubed. Each lies
//flat in y = 0, so an ordinary 3D line does the job.
float plateLineDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){
        Line2D l = PLANE_LINES[i];
        d = min(d, lineDistance(p, vec3(l.point.x, 0.0, l.point.y),
                                   vec3(l.dir.x,   0.0, l.dir.y), r));
    }
    return d;
}

//nearest of the 6 conics, as a tube around {Q = 0} intersect {y = 0}
float plateConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        Conic2D c = PLANE_CONICS[i];
        d = min(d, opCurveTube(plateConicVal(p.xz, c), plateConicGrad(p.xz, c),
                               p.y, vec3(0.0, 1.0, 0.0), r));
    }
    return d;
}

//the six blown-up points, as checkers standing on the plate. cylinderDistance
//adds its fillet to the HEIGHT (see primitives/cylinder.glsl), so the height
//argument is the true half-height minus the rounding.
float plateCheckerDist(vec3 p, float r, float halfH, float rnd, float yOff){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        vec3 c = p - vec3(POINTS[i].x, yOff, POINTS[i].y);
        d = min(d, cylinderDistance(c, r, halfH - rnd, rnd));
    }
    return d;
}


const float PLATE_HALF  = 2.0;    //the plate's xz half-width
const float PLATE_THICK = 0.05;   //and its half-thickness
const float PLATE_ROUND = 0.02;   //edge fillet (inflates, as the old Box did)
const float PLATE_TOP   = 0.05;   //curves ride the plate's top face
const float CHECK_HALF  = 0.03;   //checker half-height
const float CHECK_ROUND = 0.01;
const float CHECK_Y     = 0.08;   //checkers sit above the plate


// p is in the plate's own coordinates, with the origin at its centre
void blowUpDiagramDistance(vec3 p, float checkerRadius, float curveRadius,
                           out float plate, out float checkers, out float lines, out float conics){
    float region = plateRegion(p, PLATE_HALF);

    //the glass plate: a rounded slab. The old Box subtracted its
    //rounding from the distance, so the fillet INFLATES the extents.
    plate = boxDistance(p, vec3(PLATE_HALF, PLATE_THICK, PLATE_HALF)) - PLATE_ROUND;

    //the six points
    checkers = plateCheckerDist(p, checkerRadius, CHECK_HALF, CHECK_ROUND, CHECK_Y);

    //the 15 lines and 6 conics, riding the plate's top face and cut
    //to the plate's outline
    vec3 top = p - vec3(0.0, PLATE_TOP, 0.0);
    lines  = max(plateLineDist(top,  curveRadius), region);
    conics = max(plateConicDist(top, curveRadius), region);
}


// the plate's own corner reach, plus the checkers standing above it
float blowUpDiagramBound(vec3 p){
    return length(p - vec3(0.0, 0.05, 0.0)) - 2.95;
}
