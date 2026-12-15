// Material presets fill the Surface and Medium fields defined in
// glsl/tracer/interact/material.glsl. Tint and depth are shorthand for absorb.

import {material, isGlsl, take, REQUIRED, fail} from '../scenegen/index.js';


// Pure diffuse reflection.
export function matte(spec){
    return material(take('matte()', spec, {
        name: 'matte', diffuse: [0.5, 0.5, 0.5], bump: null,
    }));
}

export function gloss(spec){
    return material(take('gloss()', spec, {
        name: 'gloss', diffuse: [0.5, 0.5, 0.5], gloss: 0.06, roughness: 0.22,
        emit: undefined, bump: null,
    }));
}

// A metal tints both reflections and any diffuse component.
export function metal(spec){
    const options = take('metal()', spec, {
        name: 'metal', specular: metals.silver, roughness: 0.12, gloss: 1, bump: null,
    });
    return material({...options, diffuse: options.specular});
}

const optics = {
    tint: undefined, depth: undefined, absorb: undefined, glow: undefined,
    gloss: undefined, roughness: undefined, bump: null,
    ior: undefined, transmit: undefined,
};

// The modifiers supply the same optical defaults on new and existing materials.
export function glass(spec){
    const {ior, transmit, ...base} = take('glass()', spec, {...optics, name: 'glass'});
    if(ior !== undefined && typeof ior !== 'number' && !ior?.__knob){
        fail('glass(): ior takes a number or a knob. For a spatially varying index use gradedIndex().');
    }
    const clear = material(base).transparent({ior});
    return transmit === undefined ? clear : clear.transmit(transmit);
}

export function subsurface(spec){
    const {ior, transmit, meanFreePath, scatter, ...base} = take('subsurface()', spec, {
        ...optics, name: 'subsurface', meanFreePath: undefined, scatter: undefined,
    });
    return material(base).subsurface({ior, transmit, meanFreePath, scatter});
}

// The same index n(q) governs refraction at the wall and bending inside.
export function gradedIndex(spec){
    const options = take('gradedIndex()', spec, {
        ior: REQUIRED, absorb: undefined, transmit: 1,
        roughness: undefined, gloss: undefined, name: 'gradedIndex', bump: null,
    });
    if(!isGlsl(options.ior)){
        fail('gradedIndex(): ior takes a glsl`...` expression in local coordinates q. For a uniform index use glass().');
    }
    return material(options);
}

// Radiance emitted at the surface.
export function light(spec){
    return material(take('light()', spec, {name: 'light', emit: REQUIRED}));
}

// Radiance emitted per unit distance through the medium.
export function glow(spec){
    const {name, emit} = take('glow()', spec, {name: 'glow', emit: REQUIRED});
    return material({name, transmit: 1, glow: emit});
}


// Reflectance at normal incidence in linear RGB.
export const metals = {
    gold:     [1.000, 0.766, 0.336],
    copper:   [0.955, 0.637, 0.538],
    brass:    [0.910, 0.778, 0.423],
    bronze:   [0.804, 0.498, 0.306],
    silver:   [0.972, 0.960, 0.915],
    aluminum: [0.913, 0.921, 0.925],
    iron:     [0.560, 0.570, 0.580],
    chrome:   [0.550, 0.556, 0.554],
};
