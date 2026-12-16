//-------------------------------------------------
// Presets: named objects, shapes and materials for scenes to import
//
// A preset is a plain function over the public scene vocabulary, with one
// file per subject. When the same pattern turns up in several scenes, it
// becomes a preset here. A preset never adds to the generator: if one cannot
// be written with the public vocabulary, the vocabulary is missing something.
//-------------------------------------------------

export {room, studio, portraitStudio, windowRoom, rakingLight, backlitTable, sphereLight, quadLight, fog} from './studio.js';
export {fbmHeight, fbm2Height} from './fields.js';
//the named Kleinian boxes
export {kleinianStandardBox, kleinianSeahorse, kleinianSpiralBox} from './fractals.js';

export {polyhedron, wythoff, hyperbolicPolyhedron} from './polyhedra.js';

//the six regular 4-polytopes
export {fiveCell, hypercube, sixteenCell, twentyFourCell,
        oneHundredTwentyCell, sixHundredCell} from './polytopes.js';

export {matte, gloss, metal, glass, gradedIndex, subsurface, light, glow, metals} from './materials.js';
export {hyperbolicTiling} from './tilings.js';
export {apollonianPacking, descartesSeed} from './packings.js';
export {curvature, diverging, isoline, isolines, grid, checker, colorRamp, cosinePalette, pointCloudDistance} from './patterns.js';
export {patterns} from './materialPatterns.js';
export {milnor} from './milnor.js';
export {ade} from './ade.js';
export {complexDynamics, julia, mandelbrot, newtonCubic, juliaStack, juliaCutout, mandelbrotCutout} from './dynamics.js';
export {
    procedural, proceduralMetal,
    lapis, marble, concrete, agate, granite, slate,
    walnut, maple, oak, burl,
    celadon, stoneware,
} from './procedural.js';
