// Enneper's surface. The degree-nine polynomial has zero gradient along
// two regular diagonals. Keep the squared parameter radius t instead.
//
// For z = u² - v² and t = u² + v², the parametrization gives
//     x = u(1 + t/3 - 2z/3),   y = v(1 + t/3 + 2z/3).
// Adding the squares gives t(1 + t/3)² = x² + y² + 4z²/3.
// Substitute t + 2 = 2 cosh(w) and solve for the nonnegative root.
float enneperParameterRadius2(vec3 p){
    float s = dot(p.xy,p.xy) + (4.0/3.0)*p.z*p.z;
    return 2.0*cosh(acosh(1.0 + 4.5*s)/3.0) - 2.0;
}

// Subtracting the squares gives x² - y² = z*b.
// Differentiate the cubic implicitly, so dt/ds = 1/(a*(1+t))
// stays finite at the origin. Then db/ds at fixed z is -2/(3a).
vec4 enneperField(vec3 p){
    float t = enneperParameterRadius2(p);
    float a = 1.0 + t/3.0;
    float z = p.z;
    float b = a*(1.0 - t) + 4.0*z*z/9.0;
    float value = z*b - p.x*p.x + p.y*p.y;

    // Differentiate at fixed t, then add the dependence through s.
    vec3 direct = vec3(-2.0*p.x, 2.0*p.y, b + 8.0*z*z/9.0);
    vec3 gradS = vec3(2.0*p.xy, 8.0*z/3.0);
    float dbds = -2.0/(3.0*a);
    return vec4(direct + z*dbds*gradS, value);
}

float enneperDistance(vec3 p, float size){
    return size*varietyDistance(enneperField(p/size));
}

// At a double curve one of the two factors multiplying u and v changes
// sign. Swap the two finishes there to follow each sheet continuously.
bool enneperReverseData(vec3 q, float size){
    vec3 p = q/size;
    return 2.0*abs(p.z) > 3.0 + enneperParameterRadius2(p);
}
