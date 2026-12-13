//-------------------------------------------------
// Dual numbers for forward-mode automatic differentiation
//
// A vec4 holds (value, dx, dy, dz). Seed x with (x, 1, 0, 0) and
// similarly for y and z. The last three entries of the result
// give the gradient.
//
// The d prefix marks operations on dual numbers. Use ordinary
// vector arithmetic to add or subtract two duals, multiply by a
// scalar or divide by a scalar. A constant c is (c, 0, 0, 0).
//-------------------------------------------------

vec4 dMul(vec4 a, vec4 b){
    return vec4(a.x*b.x, a.x*b.yzw + b.x*a.yzw);
}
vec4 dMul(vec4 a, vec4 b, vec4 c){ return dMul(a, dMul(b, c)); }
vec4 dMul(vec4 a, vec4 b, vec4 c, vec4 d){ return dMul(dMul(a, b), dMul(c, d)); }

vec4 dSqr(vec4 a){ return vec4(a.x*a.x, 2.0*a.x*a.yzw); }

vec4 dInv(vec4 a){ return vec4(1.0/a.x, -a.yzw/(a.x*a.x)); }

vec4 dDiv(vec4 a, vec4 b){
    return vec4(a.x/b.x, (b.x*a.yzw - a.x*b.yzw)/(b.x*b.x));
}

vec4 dSqrt(vec4 a){
    float r = sqrt(a.x);
    return vec4(r, 0.5*a.yzw/r);
}

vec4 dSinh(vec4 a){ return vec4(sinh(a.x), cosh(a.x)*a.yzw); }
vec4 dCosh(vec4 a){ return vec4(cosh(a.x), sinh(a.x)*a.yzw); }
vec4 dExp(vec4 a){ return exp(a.x)*vec4(1.0, a.yzw); }
vec4 dSin(vec4 a){ return vec4(sin(a.x), cos(a.x)*a.yzw); }
vec4 dCos(vec4 a){ return vec4(cos(a.x), -sin(a.x)*a.yzw); }
vec4 dTan(vec4 a){ return vec4(tan(a.x), a.yzw/(cos(a.x)*cos(a.x))); }

//a real power. only for a positive value: use dSqr/dMul for whole powers
vec4 dPow(vec4 a, float p){ return pow(a.x, p - 1.0)*vec4(a.x, p*a.yzw); }
