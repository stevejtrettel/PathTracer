//----------------------------------------------------------------------------
// The vocabulary: the part of the shape library compiled into every shader.
//
// It is operators, plane profiles and six primitives. Any shape file, and any
// GLSL written in a scene, may call these with no declaration. Every other
// shape file is content: the generator puts it in a shader only when a scene
// names it.
//
// The rule: content calls the vocabulary, and content never calls content. So
// there is nothing to resolve between files. If two content files need the
// same maths, move it here.
//
// This include list is the definition: the catalogue reads it
// (js/scenegen/catalogue.js) to know what is already compiled. A file added
// here goes into every shader, so add one only if it is used all the time.
// box, cylinder, cone and torus must be here, because content files call them.
//
// Order matters: GLSL needs a function defined before it is called. So the
// operators come first, and a primitive built on another comes after it.
//
// Names:
//   <stem>Distance / Bound / Trace / <Name>Data   what the catalogue reads
//   sd<Name>2D                                    a plane profile
//   h2<Name>                                      hyperbolic plane geometry
//   hyp<Name>                                     Poincaré ball geometry
//   op<Verb>                                      an operator (ops/ only)
//   <stem>_helper                                 private to its file
//
// docs/shape-library.md has the reasoning.
//----------------------------------------------------------------------------

#include ./ops/smooth.glsl
#include ./ops/fold.glsl
#include ./ops/inversion.glsl
#include ./ops/carve.glsl
#include ./ops/curve.glsl
#include ./ops/complex.glsl
#include ./ops/poincare.glsl
#include ./ops/hyperbolicPlane.glsl
#include ./ops/polyhedra.glsl

#include ./profiles.glsl

#include ./primitives/box.glsl
#include ./primitives/cone.glsl
#include ./primitives/cylinder.glsl
#include ./primitives/halfSpace.glsl
#include ./primitives/ball.glsl
#include ./primitives/torus.glsl
