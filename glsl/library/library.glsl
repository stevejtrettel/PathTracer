// Shared by generated and handwritten scenes. Define functions before callers.
// Equation sources in shapes/varieties/ are inputs to the equation compiler.

#include ./shapes/ops/curve.glsl
#include ./shapes/ops/fold.glsl
#include ./shapes/ops/inversion.glsl
#include ./shapes/ops/smooth.glsl

#include ./math/complex.glsl
#include ./math/dualNumbers.glsl
#include ./math/curvature.glsl
#include ./math/hyperbolicPlane.glsl
#include ./math/poincare.glsl
#include ./math/polyhedra.glsl

#include ./shapes/profiles.glsl

#include ./shapes/primitives/ball.glsl
#include ./shapes/primitives/box.glsl
#include ./shapes/primitives/cone.glsl
#include ./shapes/primitives/cylinder.glsl
#include ./shapes/primitives/halfSpace.glsl
#include ./shapes/primitives/torus.glsl
#include ./shapes/primitives/boxFrame.glsl
#include ./shapes/primitives/capsule.glsl
#include ./shapes/primitives/doubleCone.glsl
#include ./shapes/primitives/ellipsoid.glsl
#include ./shapes/primitives/line.glsl
#include ./shapes/primitives/triangle.glsl

#include ./modifiers/carve.glsl
#include ./modifiers/crack.glsl
#include ./modifiers/engrave.glsl
#include ./modifiers/flute.glsl
#include ./modifiers/hammer.glsl
#include ./modifiers/weather.glsl

#include ./materials/agate.glsl
#include ./materials/burl.glsl
#include ./materials/celadon.glsl
#include ./materials/concrete.glsl
#include ./materials/granite.glsl
#include ./materials/lapis.glsl
#include ./materials/maple.glsl
#include ./materials/marble.glsl
#include ./materials/oak.glsl
#include ./materials/slate.glsl
#include ./materials/stoneware.glsl
#include ./materials/walnut.glsl

#include ./shapes/environments/cove.glsl
#include ./shapes/environments/room.glsl

// Exact intersections and local normals
#include ./shapes/trace/ball.glsl
#include ./shapes/trace/box.glsl
#include ./shapes/trace/halfSpace.glsl
#include ./shapes/trace/room.glsl
#include ./shapes/trace/cove.glsl
#include ./shapes/trace/quad.glsl

#include ./shapes/fractals/apollonian.glsl
#include ./shapes/fractals/dynamics.glsl
#include ./shapes/fractals/kleinian.glsl
#include ./shapes/fractals/menger.glsl
#include ./shapes/fractals/tangentPacking.glsl

#include ./shapes/objects/bottle.glsl
#include ./shapes/objects/bottleTorus.glsl
#include ./shapes/objects/bunny.glsl
#include ./shapes/objects/cocktailGlass.glsl
#include ./shapes/objects/gem.glsl
#include ./shapes/objects/pint.glsl

#include ./shapes/topology/hopfFiber.glsl
#include ./shapes/topology/kleinBottle.glsl
#include ./shapes/topology/milnor.glsl
#include ./shapes/topology/mobiusBand.glsl
#include ./shapes/topology/torusKnot.glsl

#include ./shapes/hyperbolic/hypCoxCube.glsl
#include ./shapes/hyperbolic/hypDod.glsl
#include ./shapes/hyperbolic/hypPolyhedron.glsl
#include ./shapes/hyperbolic/idealOctahedron.glsl
#include ./shapes/hyperbolic/poincare.glsl

#include ./shapes/polytopes/dodecahedron.glsl
#include ./shapes/polytopes/icosahedron.glsl
#include ./shapes/polytopes/octahedron.glsl
#include ./shapes/polytopes/tetrahedron.glsl
#include ./shapes/polytopes/polytope4D.glsl
#include ./shapes/polytopes/reflectionPolyhedron.glsl

#include ./shapes/tilings/coxeter.glsl
#include ./shapes/tilings/lattice.glsl
#include ./shapes/tilings/planeTiling.glsl

#include ./shapes/variety.glsl
