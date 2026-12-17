// Shared by generated and handwritten scenes. Define functions before callers.
// Equation sources in shapes/varieties/ are inputs to the equation compiler.

#include ./shapes/ops/curve.glsl
#include ./shapes/ops/fold.glsl
#include ./shapes/ops/inversion.glsl
#include ./shapes/ops/smooth.glsl

#include ./math/complex.glsl
#include ./math/dualNumbers.glsl
#include ./math/curvature.glsl
#include ./math/surfaces.glsl
#include ./math/poincare.glsl
#include ./math/hyperbolicPlane.glsl
#include ./math/coxeter.glsl
#include ./math/polyhedra.glsl
#include ./math/descartes.glsl
#include ./math/apollonian.glsl
#include ./math/cubicInversion.glsl

#include ./shapes/profiles.glsl
#include ./shapes/variety.glsl

#include ./shapes/sdf/primitives/ball.glsl
#include ./shapes/sdf/primitives/box.glsl
#include ./shapes/sdf/primitives/cone.glsl
#include ./shapes/sdf/primitives/cylinder.glsl
#include ./shapes/sdf/primitives/halfSpace.glsl
#include ./shapes/sdf/primitives/torus.glsl
#include ./shapes/sdf/primitives/boxFrame.glsl
#include ./shapes/sdf/primitives/capsule.glsl
#include ./shapes/sdf/primitives/doubleCone.glsl
#include ./shapes/sdf/primitives/ellipsoid.glsl
#include ./shapes/sdf/primitives/line.glsl
#include ./shapes/sdf/primitives/triangle.glsl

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

// Exact intersections and local normals
#include ./shapes/trace/ball.glsl
#include ./shapes/trace/box.glsl
#include ./shapes/trace/halfSpace.glsl
#include ./shapes/trace/room.glsl
#include ./shapes/trace/cove.glsl
#include ./shapes/trace/quad.glsl

#include ./shapes/sdf/fractals/apollonian.glsl
#include ./shapes/sdf/fractals/descartes.glsl
#include ./shapes/sdf/fractals/dynamics.glsl
#include ./shapes/sdf/fractals/kleinian.glsl
#include ./shapes/sdf/fractals/menger.glsl
#include ./shapes/sdf/fractals/soddy.glsl

#include ./shapes/sdf/objects/bottle.glsl
#include ./shapes/sdf/objects/bottleTorus.glsl
#include ./shapes/sdf/objects/cocktailGlass.glsl
#include ./shapes/sdf/objects/gem.glsl
#include ./shapes/sdf/objects/pint.glsl

#include ./shapes/sdf/topology/costaSeeds.glsl
#include ./shapes/sdf/topology/costa.glsl
#include ./shapes/sdf/topology/enneper.glsl
#include ./shapes/sdf/topology/hopfFiber.glsl
#include ./shapes/sdf/topology/kleinBottle.glsl
#include ./shapes/sdf/topology/milnor.glsl
#include ./shapes/sdf/topology/mobiusBand.glsl
#include ./shapes/sdf/topology/torusKnot.glsl

#include ./shapes/sdf/hyperbolic/hypCoxCube.glsl
#include ./shapes/sdf/hyperbolic/hypDod.glsl
#include ./shapes/sdf/hyperbolic/hypPolyhedron.glsl
#include ./shapes/sdf/hyperbolic/idealOctahedron.glsl
#include ./shapes/sdf/hyperbolic/poincare.glsl

#include ./shapes/sdf/polytopes/dodecahedron.glsl
#include ./shapes/sdf/polytopes/icosahedron.glsl
#include ./shapes/sdf/polytopes/octahedron.glsl
#include ./shapes/sdf/polytopes/tetrahedron.glsl
#include ./shapes/sdf/polytopes/polytope4D.glsl
#include ./shapes/sdf/polytopes/reflectionPolyhedron.glsl

#include ./shapes/sdf/tilings/honeycomb.glsl
#include ./shapes/sdf/tilings/lattice.glsl
#include ./shapes/sdf/tilings/planeTiling.glsl
