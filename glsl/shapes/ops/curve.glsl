//----------------------------------------------------------------------------
// ops: curve. A tube around the curve where two implicit surfaces cross.
//
// For two scalar fields f and g, {f = 0} and {g = 0} are surfaces, and where
// both are zero is a curve. Two uses: the edge where a variety is cut off by
// its clip shape, and the curve where two varieties meet.
//
// The simple estimate sqrt(dist_f^2 + dist_g^2) is right only where the
// surfaces cross at a right angle. So f's distance is measured along g's
// surface instead: f's gradient is flattened into g's tangent plane, and then
// the two distances are perpendicular.
//
//     n  = normalize(grad g)          g's normal
//     t  = grad f - (grad f . n) n    f's gradient, flattened into {g = 0}
//     df = |f| / |t|                  distance to {f = 0} along {g = 0}
//     result = 0.5*(sqrt(df*df + g*g) - radius)
//
// The 0.5 is a safety factor chosen by eye. These are first-order estimates
// and can overshoot where a surface curves sharply, and a march that
// oversteps a thin tube goes through it.
//
// The caller gives the value and gradient of both fields, at the same point.
// A variety already returns vec4(gradient, value). For a clip shape:
//
//     sphere of radius R    g = length(q) - R,  grad g = normalize(q)
//     box, half-widths h    g = boxDistance(q, h)
//                           grad g = normalize(max(abs(q) - h, 0.0)*sign(q))
//                           (outside the box)
//----------------------------------------------------------------------------


// a tube of `radius` around the curve where f = 0 and g = 0.
//   fVal, fGrad   the first field's value and gradient at the point
//   gVal, gGrad   the second field's value and gradient at the point
float opCurveTube(float fVal, vec3 fGrad, float gVal, vec3 gGrad, float radius){
    vec3  n = normalize(gGrad);
    vec3  t = fGrad - dot(fGrad, n)*n;        //f's gradient, flattened into {g = 0}
    float df = abs(fVal)/max(length(t), 1.0e-6);
    return 0.5*(sqrt(df*df + gVal*gVal) - radius);
}
