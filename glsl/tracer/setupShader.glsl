//---------------------------------------------------------------------
//INCLUDES
//all the other code that are needed to set up a scene
//-----------------------------------------------------------------------

#include 1Setup/_setup.glsl
#include 2Space/_space.glsl
#include 3Materials/_materials.glsl

//the part of the shape library every scene gets: the primitives, and the
//operators that combine and fold them. the rest of the library (models,
//fractals, tilings, ...) is added only when a scene uses it.
//see docs/shape-library.md
#include ../shapes/_vocabulary.glsl
