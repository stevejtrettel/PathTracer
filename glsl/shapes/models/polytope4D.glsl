//----------------------------------------------------------------------------
// polytope4D: the six regular polytopes of R^4, as a wireframe (a ball at
// each vertex and a tube along each edge), projected stereographically from
// S^3 into R^3. The six named figures are in js/presets/polytopes.js.
//
// In the order the code runs:
//   1. the point is taken to the unit S^3 by the inverse projection;
//   2. the spin rotates it there. This turns the figure in 4D and does not
//      move it in 3D;
//   3. p4_fold reflects it into the fundamental domain of the Coxeter group.
//      After that, one vertex and four edges stand for the whole polytope;
//   4. the distances to that vertex and those edges are spherical, and p4_DD
//      turns each into the Euclidean distance seen under the projection.
//
// `type` is the Coxeter parameter (3, 4 or 5) and `coords` picks a point of
// the fundamental domain:
//   type 3, (0,1,0,0)   5-cell           type 4, (0,0,1,0)   24-cell
//   type 4, (0,1,0,0)   hypercube        type 5, (0,1,0,0)   120-cell
//   type 4, (0,0,0,1)   16-cell          type 5, (0,0,0,1)   600-cell
//
// The fold runs 3, 8 or 15 times for type 3, 4 or 5, so the 120-cell and the
// 600-cell cost much more than the others.
//
// The shape is one region. `partData` says whether a vertex or an edge was
// hit (docs/shape-data.md), and a material may choose by it. Both parts share
// one interior.
//
// There is no bound. The extent depends on the spin: as it turns, cells pass
// through the projection point and go off to infinity. To make the figure
// finite, clip it.
//----------------------------------------------------------------------------


//the two parts, as partData reports them
const int P4_VERTEX = 0;
const int P4_EDGE   = 1;


//how many times the fold must run for this Coxeter group
int p4_iterates(int type){
    if(type == 3){ return 3; }
    if(type == 4){ return 8; }
    if(type == 5){ return 15; }
    return 10;
}


//reflect into the fundamental domain
vec4 p4_fold(vec4 pos, vec4 nc, vec4 nd, int iterates){
    for(int i = 0; i < 15; i++){
        if(i > iterates){ break; }
        pos.xy = abs(pos.xy);
        float t = -2.*min(0., dot(pos, nc));
        pos += t*nc;
        t = -2.*min(0., dot(pos, nd));
        pos += t*nd;
    }
    return pos;
}


//a spherical distance on the unit S^3, given by its cosine ca and sine sa, as
//the Euclidean distance seen from a point at radius r under the projection
float p4_DD(float ca, float sa, float r){
    return r - (2.*r*ca - (1. - r*r)*sa)/((1. - r*r)*ca + 2.*r*sa + 1. + r*r);
}


float p4_toVertex(vec4 z, vec4 pVec, float r){
    float ca = dot(z, pVec);
    float sa = 0.5*length(pVec - z)*length(pVec + z);
    return p4_DD(ca, sa, r);
}


//distance to the edge in the plane of pVec and the mirror normal n
float p4_toSegment(vec4 z, vec4 n, vec4 pVec, float r){
    //pmin: z projected onto that plane, and then back onto the sphere
    float zn = dot(z, n), zp = dot(z, pVec), np = dot(n, pVec);
    float alpha = zp - zn*np, beta = zn - zp*np;
    vec4  pmin  = normalize(alpha*pVec + min(0., beta)*n);

    float ca = dot(z, pmin), sa = 0.5*length(pmin - z)*length(pmin + z);
    return p4_DD(ca, sa, r);
}


//the four edges left after the fold
float p4_toEdges(vec4 z, vec4 nc, vec4 nd, vec4 pVec, float r){
    float da = p4_toSegment(z, vec4(1., 0., 0., 0.), pVec, r);
    float db = p4_toSegment(z, vec4(0., 1., 0., 0.), pVec, r);
    float dc = p4_toSegment(z, nc, pVec, r);
    float dd = p4_toSegment(z, nd, pVec, r);
    return min(min(da, db), min(dc, dd));
}


//for (type, coords): the two mirror normals, and the point whose orbit is
//the polytope's vertices
void p4_setup(int type, vec4 coords, out vec4 nc, out vec4 nd, out vec4 pVec){
    float cospin  = cos(PI/float(type));
    float isinpin = 1./sin(PI/float(type));
    float scospin = sqrt(2./3. - cospin*cospin);
    float issinpin = 1./sqrt(3. - 4.*cospin*cospin);

    nc = 0.5*vec4(0., -1., sqrt(3.), 0.);
    nd = vec4(-cospin, -0.5, -0.5/sqrt(3.), scospin);

    vec4 pabc = vec4(0., 0., 0., 1.);
    vec4 pbdc = 0.5*sqrt(3.)*vec4(scospin, 0., 0., cospin);
    vec4 pcda = isinpin*vec4(0., 0.5*sqrt(3.)*scospin, 0.5*scospin, 1./sqrt(3.));
    vec4 pdba = issinpin*vec4(0., 0., 2.*scospin, 1./sqrt(3.));

    pVec = normalize(coords.x*pabc + coords.y*pbdc + coords.z*pcda + coords.w*pdba);
}


//project, spin, fold, and measure both parts
void p4_parts(vec3 p, int type, vec4 coords, vec3 spinAxis, float spinAngle,
              out float vertexDist, out float edgeDist){
    vec4 nc, nd, pVec;
    p4_setup(type, coords, nc, nd, pVec);

    //onto the sphere
    float r = length(p);
    vec4  z = vec4(2.*p, 1. - r*r)*(1./(1. + r*r));

    //spin it there, then fold
    z.xyw = rot3AxisAngle(normalize(spinAxis), spinAngle)*z.xyw;
    z = p4_fold(z, nc, nd, p4_iterates(type));

    vertexDist = p4_toVertex(z, pVec, r);
    edgeDist   = p4_toEdges(z, nc, nd, pVec, r);
}


// p is in the polytope's own coordinates. `spinAxis` and `spinAngle` (in
// degrees) are the rotation of S^3.
float polytope4DDistance(vec3 p, int type, vec4 coords, float vertexRad, float edgeRad,
                         vec3 spinAxis, float spinAngle){
    float v, e;
    p4_parts(p, type, coords, spinAxis, spinAngle, v, e);
    return min(v - vertexRad, e - edgeRad);
}


// which part was hit: P4_VERTEX or P4_EDGE
int polytope4DPartData(vec3 q, int type, vec4 coords, float vertexRad, float edgeRad,
                       vec3 spinAxis, float spinAngle){
    float v, e;
    p4_parts(q, type, coords, spinAxis, spinAngle, v, e);
    return (v - vertexRad < e - edgeRad) ? P4_VERTEX : P4_EDGE;
}
