//-------------------------------------------------
// Fractal presets: the named Kleinian boxes
//
// glsl/shapes/fractals/kleinian.glsl is one distance estimator. (kleinR, kleinI) are
// the group's generators, and box, inversion, size and fold say which
// Kleinian box they act in. The well-known boxes are named here, so a scene
// names one instead of typing its six constants.
//-------------------------------------------------

import {lib, take, REQUIRED} from '../scenegen/index.js';


//the "standard box" (shadertoy "kleinian escape", Muhammad Ahmad): unit wrap
//box, the inversion sphere on the x axis, full fold
const STANDARD_BOX = {
    box:             [1.0, 1.0],
    inversionCenter: [1.0, 0.96, 0.0],
    inversionRadius: 0.8,
    size:            1.1,
    fold:            1.0,
    fudge:           0.8,
};

//Jos Leys' seahorse box (shadertoy XlVXzh): a narrower, skewed wrap, the
//inversion sphere off the axis, and a gentler fold.
//
//fudge: the source marched at 0.55 with its derivative floored at 2.0. This
//estimator floors it at 1.0, so 0.55/2 never steps further than the source
//did. It can be raised by eye.
const SEAHORSE_BOX = {
    box:             [-0.8089, 0.68],     // vec2(-0.40445, 0.34)*2
    inversionCenter: [0.0, 1.0, 1.0],
    inversionRadius: 0.8,
    size:            1.0,
    fold:            0.45,
    fudge:           0.275,
};


//a box preset, as a shape builder: the scene supplies the group and the slice
const kleinianIn = (name, boxPreset) => (spec) => {
    const given = take(`${name}()`, spec, {kleinR: REQUIRED, kleinI: REQUIRED, iterations: REQUIRED, offset: REQUIRED});
    return lib.kleinian({...boxPreset, ...given});
};

export const kleinianStandardBox = kleinianIn('kleinianStandardBox', STANDARD_BOX);
export const kleinianSeahorse    = kleinianIn('kleinianSeahorse',    SEAHORSE_BOX);

//the spiral box. This one is an experiment and is not settled.
//
//The old kleinianSpiral object (in git history) is this estimator at
//(kleinR, kleinI) = (a, b) = (1.965295, 0.0182628). Each of its constants is
//one of the estimator's formulas at that point:
//  shear 0.009292650 = b/a          half-I 0.0091314 = b/2
//  sepBase 0.9826475 = a/2          sepAmp 0.4951475 = (2a - 1.95)/4
//  sepDecay 7.429425 = 7.2 - (1.95 - a)*15
//  wrap period 1.4142 = 2*box, offset -0.7071 = -box, with box = 1/sqrt(2)
//
//It differs in two ways that no parameter here can reach. It applies no
//sphere inversion, and this estimator always applies one. It also runs 16
//more refining iterations with different clamps.
//
//So this preset leaves the inversion to the scene. scenes/kleinianSpiral
//sweeps it, to see whether any setting comes close to the original. If none
//does, the spiral should be ported as its own shape file.
const SPIRAL_BOX = {
    box:   [0.7071, 0.7071],   // period sqrt(2), the spiral's lattice
    size:  1.0,                // the spiral does no size division
    fold:  1.0,                // makes sepAmp exactly (2a - 1.95)/4
};

export const kleinianSpiralBox = (spec) => {
    const given = take('kleinianSpiralBox()', spec, {kleinR: REQUIRED, kleinI: REQUIRED, iterations: REQUIRED, offset: REQUIRED,
                                                     inversionCenter: REQUIRED, inversionRadius: REQUIRED, fudge: REQUIRED});
    return lib.kleinian({...SPIRAL_BOX, ...given});
};
