// Complex numbers are vec2(real, imaginary). Addition, real scaling,
// modulus and argument are +, scalar *, length(z) and cArg(z).
vec2 cConj(vec2 z){
    return vec2(z.x, -z.y);
}

vec2 cMul(vec2 z, vec2 w){
    return vec2(z.x*w.x - z.y*w.y, z.x*w.y + z.y*w.x);
}

// Divide by a nonzero complex number.
vec2 cDiv(vec2 z, vec2 w){
    return cMul(z, cConj(w))/dot(w,w);
}

// Principal argument in radians. Choose zero at the origin so a
// colour lookup there cannot propagate an undefined angle.
float cArg(vec2 z){
    if(z.x == 0.0) return sign(z.y)*0.5*PI;
    return atan(z.y,z.x);
}

// Nonnegative integer powers by squaring. No polar branch cut at zero.
vec2 cPow(vec2 z, int exponent){
    vec2 result = vec2(1.0, 0.0);
    while(exponent > 0){
        if((exponent & 1) != 0) result = cMul(result, z);
        exponent >>= 1;
        if(exponent > 0) z = cMul(z, z);
    }
    return result;
}
