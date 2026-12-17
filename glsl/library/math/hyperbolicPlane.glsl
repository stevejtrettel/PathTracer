// H² is the upper sheet of x² + y² - z² = -1.
// Points have squared length -1. A line is its outward unit normal:
// the points on the line satisfy h2Dot(p,n) = 0.

float h2Dot(vec3 p, vec3 q){
    return dot(p.xy,q.xy) - p.z*q.z;
}

vec3 h2Disk(vec2 u){
    return hypLift(vec3(u,0)).xyw;
}

// The disk is an equatorial slice of the Poincaré ball.
float h2DiskStep(vec2 uv, float d){
    return hypToEuclidean(vec3(uv,0), d);
}

// Scale the strip |y| < 1 to |y| < pi/2.
vec3 h2Band(vec2 u){
    u *= PI/2.0;
    return vec3(sinh(u.x), sin(u.y), cosh(u.x))/cos(u.y);
}

// In the band the metric is |du|/cos(u.y) after scaling by pi/2.
// For a fixed Euclidean step, moving toward the nearer rim takes us
// furthest in the hyperbolic metric.
float h2BandStep(vec2 p, float d){
    float t = tanh(0.5*abs(d));
    float y = 0.5*PI*abs(p.y);
    return sign(d)*(4.0/PI)*atan(cos(y)*t,1.0+sin(y)*t);
}

vec3 h2TranslateX(vec3 p, float distanceX){
    p.xz = cosh(distanceX)*p.xz + sinh(distanceX)*p.zx;
    return p;
}

vec3 h2Reflect(vec3 p, vec3 n){
    return p - 2.0*h2Dot(p,n)*n;
}

float h2LineDistance(vec3 p, vec3 n){
    return asinh(abs(h2Dot(p,n)));
}

// The chord has length 2 sinh(d/2). This stays accurate near p = q.
float h2PointDistance(vec3 p, vec3 q){
    vec3 chord = p-q;
    return 2.0*asinh(0.5*sqrt(max(0.0,h2Dot(chord,chord))));
}

// Flip the time component of the cross product for Lorentz orthogonality.
vec3 h2Perpendicular(vec3 u, vec3 v){
    vec3 n = cross(u,v);
    n.z = -n.z;
    return n/sqrt(abs(h2Dot(n,n)));
}

// Reversing the two points reverses the normal.
vec3 h2Line(vec3 p, vec3 q){
    return h2Perpendicular(p,q);
}

// The mirrors must meet inside H². Choose the upper sheet.
vec3 h2Intersection(vec3 a, vec3 b){
    vec3 p = h2Perpendicular(a,b);
    return p.z < 0.0 ? -p : p;
}

struct H2Triangle {
    vec3 a, b, c;  // outward normals
    vec3 A, B, C;  // opposite corners
};

// Angles pi/p, pi/q, pi/r with sum below pi. Put A at the origin
// and b along the x axis. The remaining normal a is determined by
// <a,c> = -cos(beta), <a,b> = -cos(gamma) and <a,a> = 1.
H2Triangle h2Triangle(vec3 orders){
    vec3 angles = PI/orders;
    float alpha = angles.x, beta = angles.y, gamma = angles.z;

    vec3 b = vec3(0,-1,0);
    vec3 c = vec3(-sin(alpha),cos(alpha),0);
    vec2 n = vec2((cos(beta)+cos(alpha)*cos(gamma))/sin(alpha), cos(gamma));
    vec3 a = vec3(n,sqrt(dot(n,n)-1.0));

    vec3 A = vec3(0,0,1);
    vec3 B = h2Intersection(c,a);
    vec3 C = h2Intersection(a,b);
    return H2Triangle(a,b,c,A,B,C);
}

H2Triangle h2Triangle(int p, int q, int r){
    return h2Triangle(vec3(p,q,r));
}

// Reflect across any side that separates us from the triangle.
// Carry A along so we can measure how far its copy travelled.
vec3 h2Fold(vec3 p, H2Triangle t, out float parity, out float crossings, out float radius){
    vec3 center = t.A;
    parity = 0.0;
    crossings = 0.0;
    for(int i = 0; i < 160; i++){
        if(h2Dot(p,t.b) > 0.0){
            p = h2Reflect(p,t.b);
            center = h2Reflect(center,t.b);
            parity = 1.0 - parity;
        }
        if(h2Dot(p,t.c) > 1e-6){
            p = h2Reflect(p,t.c);
            center = h2Reflect(center,t.c);
        }
        else {
            if(h2Dot(p,t.a) <= 1e-6) break;
            p = h2Reflect(p,t.a);
            center = h2Reflect(center,t.a);
            // Correct roundoff after crossing the outer mirror.
            p.z = sqrt(1.0 + dot(p.xy,p.xy));
            crossings += 1.0;
        }
        parity = 1.0 - parity;
    }
    radius = acosh(max(1.0,center.z));
    return p;
}

vec3 h2Fold(vec3 p, H2Triangle t){
    float parity, crossings, radius;
    return h2Fold(p,t,parity,crossings,radius);
}
