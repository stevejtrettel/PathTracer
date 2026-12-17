// A glass plate carrying the plane picture behind the 27 lines: six points as
// checkers, the 15 lines through pairs of them and the 6 conics through five
// of the six. The points, lines and conics are declared in scene2d.glsl.

float plateConicVal(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return c.c0*x*x + c.c1*x*z + c.c2*x + c.c3*z*z + c.c4*z + c.c5;
}

// The conic does not involve y, so the y component of its gradient is 0.
vec3 plateConicGrad(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return vec3(2.0*c.c0*x + c.c1*z + c.c2,
                0.0,
                c.c1*x + 2.0*c.c3*z + c.c4);
}

// The square column the diagram is cut to, infinite in y.
float plateRegion(vec3 p, float halfWidth){
    vec2 d = abs(p.xz) - vec2(halfWidth);
    return max(d.x, d.y);
}

// The nearest of the 15 lines through pairs of the six points, as a tube.
// Each lies flat in y = 0, so an ordinary 3D line does the job.
float plateLineDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){
        Line2D l = PLANE_LINES[i];
        d = min(d, lineDistance(p, vec3(l.point.x, 0.0, l.point.y),
                                   vec3(l.dir.x, 0.0, l.dir.y), r));
    }
    return d;
}

// The nearest of the 6 conics, as a tube around the curve where Q = 0 meets y = 0.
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

// The half-width and half-thickness of the plate, and the rounding of its edges.
const float PLATE_HALF = 2.0;
const float PLATE_THICK = 0.05;
const float PLATE_ROUND = 0.02;
// The curves lie on the top face of the plate and the checkers stand above it.
const float PLATE_TOP = 0.05;
const float CHECK_HALF = 0.03;
const float CHECK_ROUND = 0.01;
const float CHECK_Y = 0.08;

// p is in the plate's own coordinates, with the origin at its center.
void blowUpDiagramDistance(vec3 p, float checkerRadius, float curveRadius,
                           out float plate, out float checkers, out float lines, out float conics){
    float region = plateRegion(p, PLATE_HALF);

    // Subtracting the rounding inflates the slab beyond its half-extents.
    plate = boxDistance(p, vec3(PLATE_HALF, PLATE_THICK, PLATE_HALF)) - PLATE_ROUND;

    checkers = plateCheckerDist(p, checkerRadius, CHECK_HALF, CHECK_ROUND, CHECK_Y);

    // The lines and conics are cut to the outline of the plate.
    vec3 top = p - vec3(0.0, PLATE_TOP, 0.0);
    lines = max(plateLineDist(top, curveRadius), region);
    conics = max(plateConicDist(top, curveRadius), region);
}

// A ball that reaches the corners of the plate and the checkers above it.
float blowUpDiagramBound(vec3 p){
    return length(p - vec3(0.0, 0.05, 0.0)) - 2.95;
}
