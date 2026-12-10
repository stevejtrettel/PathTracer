//@noshape
//----------------------------------------------------------------------------
// Algebraic varieties
//
// A variety is written as an equation, in plain float GLSL (the formulas are
// in glsl/shapes/varieties/). The rest is derived:
//
//   1. the gradient    the generator writes code that computes the value and
//                      the gradient together, for each equation a scene uses
//   2. the distance    DE(value, |gradient|), a first-order estimate of the
//                      distance to the zero set (math/dualNumbers.glsl)
//   3. the extent      the zero set is unbounded, so it is clipped to a shape
//   4. the thickness   a level set is infinitely thin. Left alone it is a
//                      sheet; thickened, it has an inside.
//
// This file holds 2 and 4.
//----------------------------------------------------------------------------


// data.xyz is the gradient and data.w the value, both at the scaled point.
// `scale` is the variety's zoom. By the chain rule it multiplies the gradient,
// which keeps the distance in the object's own units.
float varietyDistance(vec4 data, float scale){
    return DE(data.w, length(data.xyz)*scale);
}


// Thicken a level set into a shell with an inside: solid where
// -inner < dist < outer, so the thickness is inner + outer. Keep that well
// above 2*AT_THRESH, or the two faces cannot be told apart.
float varietyShell(float dist, float inner, float outer){
    return abs(dist - 0.5*(outer - inner)) - 0.5*(inner + outer);
}
