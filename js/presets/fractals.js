// The Kleinian presets fix the lattice, viewpoint and marching parameters.
// The group parameter is μ = -kleinI + i kleinR.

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

// The spiral has period √2. Its scene controls the outer inversion.
// A zero radius shows the lattice directly, with the usual orbit clamps.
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
