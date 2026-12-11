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

import {material, take, REQUIRED} from '../scenegen/index.js';


//======== the archetypes ====================================================

//pure diffuse
export function matte(spec){
    const {diffuse} = take('matte()', spec, {diffuse: REQUIRED});
    return material({surf: {diffuse}}).named('matte');
}

//diffuse under a shine that has no physical index: `gloss` is the reflectance
//head-on, and it rises to 1 at grazing
export function gloss(spec){
    const surf = take('gloss()', spec, {diffuse: REQUIRED, gloss: REQUIRED, roughness: REQUIRED});
    return material({surf}).named('gloss');
}

//a metal: `specular` is its measured reflectance head-on, and is also given
//to diffuse. `gloss` is 1 for a clean metal; below 1, the rest of the light
//scatters diffusely in the metal's colour, as from a dirty metal.
export function metal(spec){
    const {specular, roughness, gloss} = take('metal()', spec, {specular: REQUIRED, roughness: REQUIRED, gloss: 1});
    return material({surf: {diffuse: specular, specular, gloss, roughness}}).named('metal');
}

//shiny and opaque, physically: the index alone gives the reflection, by
//Fresnel. Light never enters (no transmit), so this is a surface only. ior
//has no default.
export function plastic(spec){
    const {diffuse, roughness, ior} = take('plastic()', spec, {diffuse: REQUIRED, roughness: REQUIRED, ior: REQUIRED});
    return material({surf: {diffuse, roughness}, interior: {ior}}).named('plastic');
}

//glass: Fresnel reflection, the rest transmitted. `transmit` is 1 for clear
//and lower for frosted. `absorb` is the absorption inside; absorbFor(tint,
//depth) computes it from a colour.
export function glass(spec){
    const {absorb, ior, transmit} = take('glass()', spec, {absorb: REQUIRED, ior: REQUIRED, transmit: 1});
    return material({surf: {transmit}, interior: {ior, absorb}}).named('glass');
}

//glass whose interior scatters. Giving an mfp is what makes the tracer walk
//the interior. scatterAtSurface is optional: it adds a thin scattering skin
//over the interior, like the milkiness on a deep-coloured body
//(glsl/tracer/trace/mediumWalk.glsl says what it models).
export function subsurface(spec){
    const interior = take('subsurface()', spec, {absorb: REQUIRED, ior: REQUIRED, mfp: REQUIRED, blur: REQUIRED, scatterAtSurface: undefined});
    return material({surf: {transmit: 1}, interior}).named('subsurface');
}

//a surface that emits. `emit` is radiance; to think in power and colour,
//multiply them where you call this (sphereLight does).
export function light(spec){
    const {emit} = take('light()', spec, {emit: REQUIRED});
    return material({surf: {emit}}).named('light');
}

//a glowing gas filling the shape: no surface to cross, and the volume emits
export function glow(spec){
    const {emit} = take('glow()', spec, {emit: REQUIRED});
    return material({surf: {transmit: 1}, interior: {emit}}).named('glow');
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
const f0Metal = (name) => ({roughness}) =>
    metal({specular: F0[name], roughness}).named(name);

export const gold     = f0Metal('gold');
export const copper   = f0Metal('copper');
export const brass    = f0Metal('brass');
export const bronze   = f0Metal('bronze');
export const silver   = f0Metal('silver');
export const aluminum = f0Metal('aluminum');
export const iron     = f0Metal('iron');
export const chrome   = f0Metal('chrome');
