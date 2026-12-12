//----------------------------------------------------------------------------
// Algebraic varieties
//
// A variety is written as an equation, in plain float GLSL (the formulas are
// in glsl/shapes/varieties/). The rest is derived:
//
//   1. the gradient    the generator writes code that computes the value and
//                      the gradient together, for each equation a scene uses
//   2. the distance    DE(value, |gradient|), a first-order estimate of the
//                      distance to the zero set (glsl/shapes/dualNumbers.glsl)
//   3. the extent      an optional clip restricts the visible part of the variety
//   4. the thickness   a level set is infinitely thin. Left alone it is a
//                      sheet; thickened with .shell(), it has an inside.
//----------------------------------------------------------------------------


// data.xyz is the gradient and data.w the value, both at the scaled point.
// `scale` is the variety's zoom. By the chain rule it multiplies the gradient,
// which keeps the distance in the object's own units.
float varietyDistance(vec4 data, float scale){
    return DE(data.w, length(data.xyz)*scale);
}
