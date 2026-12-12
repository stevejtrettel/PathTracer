//-------------------------------------------------
// Named materials
//
// A material is a set of values for the fields of the material model (the
// Surface and Medium structs in glsl/tracer/interact/material.glsl; see
// docs/generator.md §6). Every name here is a function that returns one:
//
//   the archetypes (matte to glow)   take the model's fields directly
//   the eight metals                 fix measured F0 reflectance values
//
// An archetype's arguments are the model's own field names, so a scene
// and its generated GLSL use the same words. material() itself is in
// js/scenegen/materials.js; spatially varying looks are in materialFields.js.
//-------------------------------------------------

import {material, isGlsl, take, REQUIRED, fail} from '../scenegen/index.js';


//======== the archetypes ====================================================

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

// Opaque plastic uses the medium's index for Fresnel reflection.
export function plastic(spec){
    const {name, ior, ...surface} = take('plastic()', spec, {
        diffuse: REQUIRED, roughness: REQUIRED, ior: REQUIRED, name: 'plastic',
    });
    return material({name, surface, medium: {ior}});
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


//======== measured metals ===================================================

//measured head-on reflectance of each metal (linear colour)
const F0 = {
    gold:     [1.000, 0.766, 0.336],
    copper:   [0.955, 0.637, 0.538],
    brass:    [0.910, 0.778, 0.423],
    bronze:   [0.804, 0.498, 0.306],
    silver:   [0.972, 0.960, 0.915],
    aluminum: [0.913, 0.921, 0.925],
    iron:     [0.560, 0.570, 0.580],
    chrome:   [0.550, 0.556, 0.554],
};
const f0Metal = (name) => (spec) => {
    const {roughness, gloss} = take(`${name}()`, spec, {roughness: REQUIRED, gloss: 1});
    return metal({name, specular: F0[name], roughness, gloss});
};

export const gold     = f0Metal('gold');
export const copper   = f0Metal('copper');
export const brass    = f0Metal('brass');
export const bronze   = f0Metal('bronze');
export const silver   = f0Metal('silver');
export const aluminum = f0Metal('aluminum');
export const iron     = f0Metal('iron');
export const chrome   = f0Metal('chrome');
