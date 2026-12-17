// The scene generator: everything a scene file imports.
//
// A scene is written as src/scene.js:
//
//     import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
//     export default scene({objects: [...], lights: [...], environment: ...});
//
// emit(description) writes the GLSL and collects the scene controls and
// shader options.
//
// The files, each with one job:
//
//   check.js        catching a mistake in a scene file
//   readGLSL.js     reading function signatures and masking comments
//   wrapGLSL.js     breaking long lines of generated GLSL
//   glsl.js         a value as GLSL text, and glsl`...`
//   declare.js      knob() and field(): what a scene declares by name
//   catalogue.js    reading the shape files in glsl/library/shapes/
//   shapes.js       an SDF, and the methods that change it
//   trace.js        traced lamps and backdrops with direct normals
//   honeycomb.js    Coxeter cells and repeated shapes in two views of H³
//   profiles.js     plane profiles, revolution and extrusion
//   variety.js      a shape from an equation
//   equations.js    an equation as GLSL that gives its value and gradient
//   materials.js    materials and their GLSL assignments
//   transforms.js   object placement, group() and repeated instances
//   scene.js        solid(), surface() and scene() build the description
//   emit.js         writing the scene's GLSL
//
// Named presets (matte, glass, room, sphereLight, ...) are in js/presets/,
// which imports from here and is never imported by it.

export {scene, solid, surface} from './scene.js';
export {group} from './transforms.js';
export {emit} from './emit.js';

export {honeycomb} from './honeycomb.js';
export {profile} from './profiles.js';
export {lib, shapes} from './shapes.js';
export {trace} from './trace.js';
export {variety, varieties, formulas} from './variety.js';
export {material, absorbFor} from './materials.js';

export {knob, field} from './declare.js';
export {glsl, isGlsl, lit, scalar} from './glsl.js';

// For the functions in js/presets/: checking what they are given, and
// binding a GLSL color function to a material.
export {take, REQUIRED, fail} from './check.js';
export {colorField, inputs} from './declare.js';
export {checkProperty} from './materials.js';
export {definitions} from './readGLSL.js';
