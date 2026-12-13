// A chamber for the reflection group [n,3]. The same radial mirrors
// work in Euclidean space and in the Poincaré ball.
const int POLY_FACE = 0;
const int POLY_EDGE = 1;
const int POLY_VERTEX = 2;

// The first and last mirrors are x=0 and y=0. The middle mirror makes
// angles pi/n and pi/3 with them. Fold into the positive side of all three.
vec3 polyFold(vec3 p, vec3 middle){
    for(int i = 0; i < 16; i++){
        p.xy = abs(p.xy);
        float side = dot(p, middle);
        if(side >= 0.0) break;
        p -= 2.0*side*middle;
    }
    return p;
}

// Chamber rays dual to the three mirrors. Each lies on two mirrors
// and has height s above the third. For the regular {n,3} solid they
// point at a vertex, the adjacent edge midpoint and the face centre.
// The dual {3,n} exchanges the first and last roles.
struct PolyChamber {
    vec3 middle;
    vec3 a;
    vec3 b;
    vec3 c;
};

PolyChamber polyChamber(int group){
    float c = cos(PI/float(group));
    float s = sqrt(0.75 - c*c);
    return PolyChamber(vec3(-c, -0.5, s),
                       vec3(s, 0, c), vec3(0, 0, 1), vec3(0, s, 0.5));
}

// One support plane suffices once the point is folded. Its offset is
// the projection of the adjacent vertex onto the face normal.
float polyRegular(vec3 p, int group, bool dual, float size){
    PolyChamber m = polyChamber(group);
    vec3 vertex = normalize(dual ? m.c : m.a);
    vec3 normal = normalize(dual ? m.a : m.c);
    return dot(polyFold(p, m.middle) - size*vertex, normal);
}

// Distances are ordered face, edge, vertex for either geometry.
float polyMinimum(vec3 d){
    return min(d.x, min(d.y, d.z));
}

int polyPart(vec3 d){
    if(d.z <= min(d.x, d.y)) return POLY_VERTEX;
    return d.y <= d.x ? POLY_EDGE : POLY_FACE;
}
