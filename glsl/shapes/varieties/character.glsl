// SL(2) trace coordinates, following Goldman, Mapping Class Group Dynamics
// on Surface Group Representations, sections 1.5.2 and 1.5.3.

// One-holed torus. x, y, z are traces of X, Y, XY.
// At level k the commutator has trace k - 2. Cayley's cubic occurs at k = 4.
float markoff(float x, float y, float z){
    return x*x + y*y + z*z - x*y*z;
}

// Four-holed sphere. ABCD = I, with boundary traces a, b, c, d.
// The three coordinates are traces of AB, BC, CA, in that order.
//@default goldman.a 1.0
//@default goldman.b 1.0
//@default goldman.c 1.0
//@default goldman.d 1.0
float goldman(float x, float y, float z, float a, float b, float c, float d){
    float k = 4.0 - a*a - b*b - c*c - d*d - a*b*c*d;
    float linear = (a*b + c*d)*x + (b*c + a*d)*y + (a*c + b*d)*z;
    return x*x + y*y + z*z + x*y*z - linear - k;
}
