
float L1_Norm(vec3 p){
    return abs(p.x)+abs(p.y)+abs(p.z);
}

float L2_Norm(vec3 p){
    return length(p);
}

float LInf_Norm(vec3 p){
    p=abs(p);
    return max(p.x,max(p.y,p.z));
}

// polynomial smooth min (k = 0.1);
float smin( float a, float b, float k )
{
    float h = clamp( 0.5+0.5*(b-a)/k, 0.0, 1.0 );
    return mix( b, a, h ) - k*h*(1.0-h);
}

float smax( float a, float b, float k )
{
    return -smin(-a,-b,k);
}


float smin(float a, float b){
    return smin(a,b,0.1);
}

float smax(float a, float b){
    return smax(a,b,0.1);
}

float sq(float x){return x*x;}




// Standard 2D rotation formula.
mat2 rot2(in float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }


//axis angle: right-hand rotation by angle (degrees) about the unit axis v.
//entries are listed COLUMN-major (GLSL constructor order), so this is the
//true rotation: rot3AxisAngle(v,a) * p rotates p by +a about v.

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



//rotate Z axis to the vector targetNormal
mat3 rotateZto(vec3 targetNormal) {
    vec3 from = vec3(0.0, 0.0, 1.0);
    vec3 to = normalize(targetNormal);

    float cosTheta = dot(from, to);
    vec3 rotationAxis = cross(from, to);
    float axisLength = length(rotationAxis);

    if (axisLength < 0.0001) { // parallel vectors
        if (cosTheta > 0.9999) {
            return mat3(1.0); // no rotation
        } else {
            // 180-degree rotation around X axis (any axis perpendicular to from)
            return mat3(
            1.0,  0.0,  0.0,
            0.0, -1.0,  0.0,
            0.0,  0.0, -1.0
            );
        }
    }

    vec3 k = rotationAxis / axisLength;
    float s = axisLength;
    float c = cosTheta;
    float ic = 1.0 - c;

    //entries listed COLUMN-major: this is the true rotation, so
    //rotateZto(n) * vec3(0,0,1) == normalize(n)
    return mat3(
    k.x * k.x * ic + c,        k.x * k.y * ic + k.z * s,  k.x * k.z * ic - k.y * s,
    k.y * k.x * ic - k.z * s,  k.y * k.y * ic + c,        k.y * k.z * ic + k.x * s,
    k.z * k.x * ic + k.y * s,  k.z * k.y * ic - k.x * s,  k.z * k.z * ic + c
    );
}



//right-hand rotation by theta (radians) about the z-axis
//(entries listed COLUMN-major: this is the true rotation)
mat3 rotateAboutZ(float theta){
    float c = cos(theta);
    float s = sin(theta);

    return mat3(c, s, 0,  -s, c, 0,  0, 0, 1);
}


//two unit vectors perpendicular to n and to each other
void tangentFrame(vec3 n, out vec3 t1, out vec3 t2){
    vec3 a = abs(n.x) > 0.9 ? vec3(0,1,0) : vec3(1,0,0);
    t1 = normalize(cross(n, a));
    t2 = cross(n, t1);
}
