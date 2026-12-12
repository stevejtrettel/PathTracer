// Material presets fill the Surface and Medium fields defined in
// glsl/tracer/interact/material.glsl. Each argument keeps its GLSL name.

import {material, choose, glsl, isGlsl, take, REQUIRED, fail} from '../scenegen/index.js';


// Pure diffuse reflection.
export function matte(spec){
    const {name, ...surface} = take('matte()', spec, {diffuse: REQUIRED, name: 'matte'});
    return material({name, surface});
}

// A diffuse base with a minimum reflectance at normal incidence.
export function gloss(spec){
    const {name, ...surface} = take('gloss()', spec, {
        diffuse: REQUIRED, gloss: REQUIRED, roughness: REQUIRED,
        emit: undefined, name: 'gloss',
    });
    return material({name, surface});
}

// A metal tints both reflections and any diffuse component.
export function metal(spec){
    const {name, specular, gloss, roughness} = take('metal()', spec, {
        specular: REQUIRED, roughness: REQUIRED, gloss: 1, name: 'metal',
    });
    return material({name, surface: {diffuse: specular, specular, gloss, roughness}});
}

// Glass transmits the light left after reflection. Absorption acts along the ray.
export function glass(spec){
    const {name, ior, absorb, ...surface} = take('glass()', spec, {
        ior: REQUIRED, absorb: REQUIRED, transmit: 1,
        roughness: undefined, gloss: undefined, name: 'glass',
    });
    if(typeof ior !== 'number' && !ior?.__knob){
        fail('glass(): ior takes a number or a knob. For a spatially varying index use gradedIndex().');
    }
    return material({name, surface, medium: {ior, absorb}});
}

// The same index n(q) governs refraction at the wall and bending inside.
export function gradedIndex(spec){
    const {name, ior, absorb, ...surface} = take('gradedIndex()', spec, {
        ior: REQUIRED, absorb: undefined, transmit: 1,
        roughness: undefined, gloss: undefined, name: 'gradedIndex',
    });
    if(!isGlsl(ior)){
        fail('gradedIndex(): ior takes a glsl`...` expression in local coordinates q. For a uniform index use glass().');
    }
    return material({name, surface, medium: {ior, absorb}});
}

// A transmitting surface around a scattering medium.
export function subsurface(spec){
    const {name, roughness, gloss, transmit, ...medium} = take('subsurface()', spec, {
        ior: REQUIRED, absorb: REQUIRED, meanFreePath: REQUIRED, scatter: REQUIRED,
        transmit: 1, roughness: undefined, gloss: undefined, name: 'subsurface',
    });
    return material({name, surface: {transmit, roughness, gloss}, medium});
}

// Radiance emitted at the surface.
export function light(spec){
    const {name, emit} = take('light()', spec, {emit: REQUIRED, name: 'light'});
    return material({name, surface: {emit}});
}

// Radiance emitted per unit distance through the medium.
export function glow(spec){
    const {name, emit} = take('glow()', spec, {emit: REQUIRED, name: 'glow'});
    return material({name, surface: {transmit: 1}, medium: {emit}});
}

// At each hit, choose b with probability t and a otherwise.
export function mixMaterial(a, b, t){
    return choose([glsl`randomFloat() < ${t}`, b], a);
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
