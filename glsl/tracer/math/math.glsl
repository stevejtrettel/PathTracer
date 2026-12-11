//-------------------------------------------------
// MATH HELPERS
//-------------------------------------------------

// polynomial smooth min / max (quadratic, safe at k = 0)
float smin(float a, float b, float k){
    if(k == 0.0){ return min(a, b); }
    float h = clamp(0.5 + 0.5*(b - a)/k, 0.0, 1.0);
    return mix(b, a, h) - k*h*(1.0 - h);
}

float smax(float a, float b, float k){
    return -smin(-a, -b, k);
}

float smin(float a, float b){ return smin(a, b, 0.1); }
float smax(float a, float b){ return smax(a, b, 0.1); }

float sq(float x){ return x*x; }

float LInf_Norm(vec3 p){
    p = abs(p);
    return max(p.x, max(p.y, p.z));
}


// Standard 2D rotation formula.
mat2 rot2(in float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }


// axis angle: right-hand rotation by angle (degrees) about the unit axis v.
// entries are listed COLUMN-major (GLSL constructor order), so this is the
// true rotation: rot3AxisAngle(v,a) * p rotates p by +a about v.
mat3 rot3AxisAngle(vec3 v, float angle){
    float c = cos(radians(angle));
    float s = sin(radians(angle));
    float ic = 1.0 - c;

    return mat3(
        c + ic * v.x * v.x,        ic * v.x * v.y + s * v.z,  ic * v.x * v.z - s * v.y,
        ic * v.x * v.y - s * v.z,  c + ic * v.y * v.y,        ic * v.y * v.z + s * v.x,
        ic * v.x * v.z + s * v.y,  ic * v.y * v.z - s * v.x,  c + ic * v.z * v.z
    );
}


// two unit vectors perpendicular to n and to each other
void tangentFrame(vec3 n, out vec3 t1, out vec3 t2){
    vec3 a = abs(n.x) > 0.9 ? vec3(0,1,0) : vec3(1,0,0);
    t1 = normalize(cross(n, a));
    t2 = cross(n, t1);
}
