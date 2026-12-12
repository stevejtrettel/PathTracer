//-------------------------------------------------
// Presets: named objects, shapes and materials for scenes to import
//
// A preset is a plain function over the public scene vocabulary, with one
// file per subject. When the same pattern turns up in several scenes, it
// becomes a preset here. A preset never adds to the generator: if one cannot
// be written with the public vocabulary, the vocabulary is missing something.
//-------------------------------------------------

export {room, sphereLight, fog} from './studio.js';
export {fbmHeight, fbm2Height} from './fields.js';
//the named Kleinian boxes
export {kleinianStandardBox, kleinianSeahorse, kleinianSpiralBox} from './fractals.js';

//the six regular 4-polytopes
export {fiveCell, hypercube, sixteenCell, twentyFourCell,
        oneHundredTwentyCell, sixHundredCell} from './polytopes.js';

export {matte, gloss, metal, glass, gradedIndex, subsurface, light, glow,
        mixMaterial, metals} from './materials.js';
