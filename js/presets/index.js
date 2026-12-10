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
//materials: the archetypes, then the looks
export {matte, gloss, metal, plastic, glass, subsurface, light, glow,
        terracotta, rubber,
        gold, copper, brass, bronze, silver, aluminum, iron, chrome,
        liquid, honey, diamond,
        jade, porcelain, wax, milk, marble} from './materials.js';

//material fields: looks that vary over a surface
export {mixMaterial, marbleField, woodField, graniteField, lapisField, agateField,
        damascusField, rustField, patinaField, lavaField, smudgeField,
        dustField, snowCapField, lichenField, planetField} from './materialFields.js';
