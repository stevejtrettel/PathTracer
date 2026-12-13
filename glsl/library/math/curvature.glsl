// Second-order jets. The upper 3x3 block holds the Hessian and the
// last column is (gradient, value). Linear operations use GLSL arithmetic.
mat4 jet(float value, vec3 gradient, mat3 hessian){
    return mat4(vec4(hessian[0],0.), vec4(hessian[1],0.), vec4(hessian[2],0.), vec4(gradient,value));
}
mat4 jet(float value){ return jet(value, vec3(0.), mat3(0.)); }

mat4 dMul(mat4 a, mat4 b){
    mat3 crossTerm = outerProduct(a[3].xyz, b[3].xyz);
    return jet(a[3].w*b[3].w, a[3].w*b[3].xyz + b[3].w*a[3].xyz,
               a[3].w*mat3(b) + b[3].w*mat3(a) + crossTerm + transpose(crossTerm));
}
mat4 composeJet(mat4 a, float value, float first, float second){
    vec3 g = a[3].xyz;
    return jet(value, first*g, first*mat3(a) + second*outerProduct(g,g));
}
mat4 dSqr(mat4 a){ float x = a[3].w; return composeJet(a,x*x,2.*x,2.); }
mat4 dInv(mat4 a){ float r = 1./a[3].w; return composeJet(a,r,-r*r,2.*r*r*r); }
mat4 dDiv(mat4 a, mat4 b){ return dMul(a,dInv(b)); }
mat4 dSqrt(mat4 a){ float r = sqrt(a[3].w); return composeJet(a,r,0.5/r,-0.25/(r*r*r)); }
mat4 dExp(mat4 a){ float r = exp(a[3].w); return composeJet(a,r,r,r); }
mat4 dSinh(mat4 a){ float x = a[3].w; return composeJet(a,sinh(x),cosh(x),sinh(x)); }
mat4 dCosh(mat4 a){ float x = a[3].w; return composeJet(a,cosh(x),sinh(x),cosh(x)); }
mat4 dSin(mat4 a){ float x = a[3].w; return composeJet(a,sin(x),cos(x),-sin(x)); }
mat4 dCos(mat4 a){ float x = a[3].w; return composeJet(a,cos(x),-sin(x),-cos(x)); }
mat4 dTan(mat4 a){ float r = tan(a[3].w), d = 1.+r*r; return composeJet(a,r,d,2.*r*d); }

void invStereo(mat4 x, mat4 y, mat4 z, out mat4 X, out mat4 Y, out mat4 Z, out mat4 W){
    mat4 f = 2.*dInv(jet(1.) + dSqr(x) + dSqr(y) + dSqr(z));
    X = dMul(x,f);
    Y = dMul(y,f);
    Z = dMul(z,f);
    W = jet(1.) - f;
}

struct SurfaceGeometry {
    bool regular;
    vec3 normal;
    float K;
    float H;
    float kMin;
    float kMax;
    float curvedness;
    float shapeIndex;
    vec3 dirMin;
    vec3 dirMax;
};

// Restrict d(normal) to an orthonormal tangent basis. An outward sphere
// has positive mean curvature. The equation is evaluated at scale*q.
SurfaceGeometry implicitGeometry(mat4 j, float scale){
    vec3 g = j[3].xyz;
    float size = length(g);
    if(!(size > 0.) || isinf(size))
        return SurfaceGeometry(false,vec3(0.),0.,0.,0.,0.,0.,0.,vec3(0.),vec3(0.));
    vec3 n = g/size;
    vec3 u = normalize(cross(n, abs(n.z) < 0.9 ? vec3(0,0,1) : vec3(1,0,0)));
    vec3 v = cross(n,u);
    mat3 A = mat3(j)*(scale/size);
    float a = dot(u,A*u), b = dot(u,A*v), c = dot(v,A*v);
    float H = 0.5*(a+c), K = a*c-b*b;
    float delta = length(vec2(0.5*(a-c),b));
    if(isnan(K) || isinf(K) || isnan(delta) || isinf(delta))
        return SurfaceGeometry(false,vec3(0.),0.,0.,0.,0.,0.,0.,vec3(0.),vec3(0.));
    float C = length(vec2(H,delta));
    if(isnan(C) || isinf(C))
        return SurfaceGeometry(false,vec3(0.),0.,0.,0.,0.,0.,0.,vec3(0.),vec3(0.));
    // atan(y,x) is undefined at the origin. A plane gets neutral pigment.
    float indexValue = C > 0. ? 2.0/PI * atan(H,delta) : 0.;
    // Take the longer column of A - kMin I. Both vanish at an umbilic.
    vec3 major = vec3(0.);
    if(delta > 1.e-5*C){
        float d = 0.5*(a-c);
        major = normalize(a >= c ? (delta+d)*u + b*v : b*u + (delta-d)*v);
    }
    return SurfaceGeometry(true,n,K,H,H-delta,H+delta,C,indexValue,cross(n,major),major);
}
