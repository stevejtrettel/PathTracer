//----------------------------------------------------------------------------
// hypDod: the right-angled dodecahedron of H^3, in the ball (Poincaré) model.
//
// In the ball model a hyperbolic plane is a Euclidean sphere that meets the
// unit sphere at right angles. So the solid is the unit ball with twelve such
// spheres removed, one for each face.
//
// A face sphere at distance d with radius r meets the unit sphere at right
// angles when d^2 = r^2 + 1. For the right-angled dodecahedron, c = 2/phi
// gives r = sqrt(c) and d = sqrt(c + 1). So there is no size parameter.
//
// The faces point in the icosahedron's vertex directions, (0, ±1, ±phi)
// cycled over the coordinate axes.
//
// `rCent` removes a sphere from the middle, leaving a shell. At rCent <= 0
// the solid is whole.
//----------------------------------------------------------------------------


const float HYPDOD_R = 1.1117859;                    // sqrt(c),     c = 2/phi
const float HYPDOD_D = 1.4953488;                    // sqrt(c + 1)

// the six face directions, up to sign: (0, 1, phi) cycled over the axes and
// normalized. phi = 1.6180340 and |(0, 1, phi)| = 1.9021130.
const vec3 HYPDOD_FACES[6] = vec3[6](
    vec3( 0.0,        0.5257311,  0.8506508),
    vec3( 0.8506508,  0.0,        0.5257311),
    vec3( 0.5257311,  0.8506508,  0.0),
    vec3( 0.0,       -0.5257311,  0.8506508),
    vec3( 0.8506508,  0.0,       -0.5257311),
    vec3(-0.5257311,  0.8506508,  0.0)
);


// The {5,3,4} honeycomb. Reflect the dodecahedron in each of its faces
// and keep going. To draw all those copies, reflect the point instead.

// All mirrors have the same radius. The nearest two have centers with
// the largest projections along p. They are neighbors on the icosahedron,
// so their faces share an edge. At a tie any nearest edge works.
void hypDodNearestFaces(vec3 p, out vec4 first, out vec4 second){
    float best = -1., nextBest = -1.;
    vec3 a = vec3(0.0), b = vec3(0.0);
    for(int i = 0; i < 6; i++){
        vec3 axis = HYPDOD_FACES[i];
        if(dot(p, axis) < 0.) axis = -axis;
        float score = dot(p, axis);
        if(score > best){
            b = a;
            nextBest = best;
            a = axis;
            best = score;
        }
        else if(score > nextBest){
            b = axis;
            nextBest = score;
        }
    }
    // A mirror sphere with centre c and radius r has normal (c,1)/r.
    first = vec4(HYPDOD_D*a, 1.0)/HYPDOD_R;
    second = vec4(HYPDOD_D*b, 1.0)/HYPDOD_R;
}

// The nearest face is enough for the intersection of all twelve half-spaces.
float hypDodDistance(vec3 p, float rCent){
    vec4 face, neighbor;
    hypDodNearestFaces(p, face, neighbor);
    float dist = max(length(p) - 1.0, hypPlaneGap(p, face));

    //remove the middle, if asked
    if(rCent > 0.0){
        dist = smax(dist, rCent - length(p), 0.1);
    }
    return dist;
}


// the solid is the unit ball with parts removed, so the unit ball contains it
float hypDodBound(vec3 p, float rCent){
    return length(p) - 1.0;
}


float hypDodEdgeDist(vec3 p){
    vec4 a, b;
    for(int i = 0; i < 24; i++){
        hypDodNearestFaces(p, a, b);
        if(hypPlaneSide(p, a) <= 0.0) break;
        p = hypReflect(p, a);
    }
    return hypEdgeDistance(p, a, b);
}

// tubeRadius is hyperbolic. cutRadius is Euclidean, at most 0.98.
// Stop short of the ideal boundary where the cells become arbitrarily small.
float hypDodHoneycombDistance(vec3 p, float tubeRadius, float cutRadius){
    float r = length(p);
    float cut = r - cutRadius;
    if(r >= 0.99) return cut;

    float d = hypDodEdgeDist(p) - tubeRadius;
    return max(cut, hypToEuclidean(p, d));
}

float hypDodHoneycombBound(vec3 p, float cutRadius){
    return length(p) - cutRadius;
}
