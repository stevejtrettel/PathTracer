// Material presets fill the Surface and Medium fields defined in
// glsl/tracer/interact/material.glsl. Tint and depth are shorthand for absorb.

import {material, absorbFor, glsl, lit, isGlsl, take, REQUIRED, fail} from '../scenegen/index.js';


// Pure diffuse reflection.
export function matte(spec){
    const {name, ...surface} = take('matte()', spec, {diffuse: [0.5, 0.5, 0.5], name: 'matte'});
    return material({name, surface});
}

// A diffuse base with a minimum reflectance at normal incidence.
export function gloss(spec){
    const {name, ...surface} = take('gloss()', spec, {
        diffuse: [0.5, 0.5, 0.5], gloss: 0.06, roughness: 0.22,
        emit: undefined, name: 'gloss',
    });
    return material({name, surface});
}

// A metal tints both reflections and any diffuse component.
export function metal(spec){
    const {name, specular, gloss, roughness} = take('metal()', spec, {
        specular: metals.silver, roughness: 0.12, gloss: 1, name: 'metal',
    });
    return material({name, surface: {diffuse: specular, specular, gloss, roughness}});
}

// A tint is the fraction of linear RGB left after traveling depth units.
// Keep absorbFor in the shader so a tint or depth knob stays live.
function transmission(where, spec, defaults){
    const {tint, depth, absorb, ...options} = take(where, spec, {
        ...defaults, absorb: undefined, tint: undefined, depth: undefined,
    });
    if(tint === undefined){
        if(depth !== undefined) fail(`${where}: depth needs a tint`);
        return {...options, absorb};
    }
    if(absorb !== undefined) fail(`${where}: choose tint or absorb, not both`);
    lit('vec3', tint);
    if(Array.isArray(tint) && tint.some(x => x < 0 || x > 1)){
        fail(`${where}: tint needs linear RGB values between 0 and 1`);
    }
    const distance = depth === undefined ? 1 : depth;
    lit('float', distance);
    if((typeof distance === 'number' && distance <= 0) || (distance?.__knob && (distance.min <= 0 || distance.value <= 0))){
        fail(`${where}: depth must be positive throughout its range`);
    }
    const units = distance?.type === 'int' ? glsl`float(${distance})` : distance;
    return {...options, absorb: absorbFor(tint, units)};
}

// Glass transmits the light left after reflection. Absorption acts along the ray.
export function glass(spec){
    const {name, ior, absorb, ...surface} = transmission('glass()', spec, {
        ior: 1.5, transmit: 1, roughness: undefined, gloss: undefined, name: 'glass',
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
    const {name, roughness, gloss, transmit, ...medium} = transmission('subsurface()', spec, {
        ior: 1.4, meanFreePath: 0.1, scatter: 1,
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
