//-------------------------------------------------
//The FRAME Struct
//
// a similarity transformation of R3: rotate, scale, translate.
// used to place (and size) objects in the world: an object is authored
// in its own local coordinates and carried into the scene by its frame.
//
// world -> local is exact and cheap: the inverse of the rotation is its
// transpose, which GLSL applies via vector*matrix multiplication.
// distances measured in local units convert to world units by *scale.
//-------------------------------------------------

struct Frame {
    mat3 rot;    //orthogonal: columns are the local axes in world coordinates
    vec3 pos;    //world position of the local origin
    float scale; //uniform scale, > 0
};

const Frame IDENTITY_FRAME = Frame(mat3(1.), vec3(0.), 1.);


//---- applying frames --------------

//points
vec3 toLocal( Frame f, vec3 p ){
    return ((p - f.pos) * f.rot) / f.scale;
}

vec3 toWorld( Frame f, vec3 p ){
    return f.rot * (f.scale * p) + f.pos;
}

//directions: rotation only (uniform scale preserves angles)
vec3 dirToLocal( Frame f, vec3 v ){
    return v * f.rot;
}

vec3 dirToWorld( Frame f, vec3 v ){
    return f.rot * v;
}

//tangent vectors
Vector toLocal( Frame f, Vector v ){
    return Vector( toLocal(f, v.pos), dirToLocal(f, v.dir) );
}

Vector toWorld( Frame f, Vector v ){
    return Vector( toWorld(f, v.pos), dirToWorld(f, v.dir) );
}


//---- the group structure --------------

//apply b, then a
Frame composeFrames( Frame a, Frame b ){
    return Frame( a.rot * b.rot, a.pos + a.rot * (a.scale * b.pos), a.scale * b.scale );
}

Frame invFrame( Frame f ){
    mat3 rotInv = transpose(f.rot);
    return Frame( rotInv, -(rotInv * f.pos) / f.scale, 1. / f.scale );
}


//---- making frames --------------

//place at pos (no rotation, unit scale)
Frame makeFrame( vec3 pos ){
    return Frame( mat3(1.), pos, 1. );
}

//place at pos with a uniform scale
Frame makeFrame( vec3 pos, float scale ){
    return Frame( mat3(1.), pos, scale );
}

//rotate angle degrees about axis, then place at pos
Frame makeFrame( vec3 pos, vec3 axis, float angle ){
    return Frame( rot3AxisAngle(normalize(axis), angle), pos, 1. );
}

//rotate angle degrees about axis, place at pos, with a uniform scale
Frame makeFrame( vec3 pos, vec3 axis, float angle, float scale ){
    return Frame( rot3AxisAngle(normalize(axis), angle), pos, scale );
}

//frame whose local z-axis points along the given normal
//(for planes and other surface-like objects placed by point + normal)
Frame makeFrameNormal( vec3 pos, vec3 normal ){
    return Frame( rotateZto(normalize(normal)), pos, 1. );
}
