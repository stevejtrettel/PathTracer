//-------------------------------------------------
// Named materials
//
// A material is a set of values for the fields of the material model (the
// Surface and Medium structs in glsl/tracer/interact/material.glsl; see
// docs/generator.md §5). Every name here is a function that returns one.
// There are two groups, and they differ only in how many fields they fix:
//
//   the archetypes (matte to glow)       take the model's fields directly
//   the looks (terracotta, honey, ...)   fix most fields to tuned values
//
// An archetype's arguments are the model's own field names, so a scene
// and its generated GLSL use the same words. A look may take a `tint`
// instead: the colour seen through some depth of the material, which
// absorbFor() turns into the `absorb` field. The looks other than the metals
// have not been judged by eye and their arguments are not settled (ROADMAP.md).
//
// material() itself, which takes raw fields, is in js/scenegen/materials.js.
// Looks that vary over a surface are in materialFields.js.
//-------------------------------------------------

import {material, withSurface, named, absorbFor, checkArgs} from '../scenegen/index.js';


//======== the archetypes ====================================================

//pure diffuse
export function matte(spec){
    checkArgs('matte', spec, ['diffuse']);
    return named('matte', material({surf: {diffuse: spec.diffuse}}));
}

//diffuse under a shine that has no physical index: `gloss` is the reflectance
//head-on, and it rises to 1 at grazing
export function gloss(spec){
    checkArgs('gloss', spec, ['diffuse', 'gloss', 'roughness']);
    return named('gloss', material({surf: {diffuse: spec.diffuse, gloss: spec.gloss, roughness: spec.roughness}}));
}

//a metal: `specular` is its measured reflectance head-on, and is also given
//to diffuse. `gloss` is 1 for a clean metal; below 1, the rest of the light
//scatters diffusely in the metal's colour, as from a dirty metal.
export function metal(spec){
    checkArgs('metal', spec, ['specular', 'roughness'], ['gloss']);
    return named('metal', material({surf: {diffuse: spec.specular, specular: spec.specular,
                                           gloss: spec.gloss ?? 1, roughness: spec.roughness}}));
}

//shiny and opaque, physically: the index alone gives the reflection, by
//Fresnel. Light never enters (no transmit), so this is a surface only. ior
//has no default.
export function plastic(spec){
    checkArgs('plastic', spec, ['diffuse', 'roughness', 'ior']);
    return named('plastic', material({surf: {diffuse: spec.diffuse, roughness: spec.roughness},
                                      interior: {ior: spec.ior}}));
}

//glass: Fresnel reflection, the rest transmitted. `transmit` is 1 for clear
//and lower for frosted. `absorb` is the absorption inside; absorbFor(tint,
//depth) computes it from a colour.
export function glass(spec){
    checkArgs('glass', spec, ['absorb', 'ior'], ['transmit']);
    return named('glass', material({surf: {transmit: spec.transmit ?? 1},
                                    interior: {ior: spec.ior, absorb: spec.absorb}}));
}

//glass whose interior scatters. Giving an mfp is what makes the tracer walk
//the interior. scatterAtSurface is optional: it adds a thin scattering skin
//over the interior, like the milkiness on a deep-coloured body
//(glsl/tracer/trace/mediumWalk.glsl says what it models).
export function subsurface(spec){
    checkArgs('subsurface', spec, ['absorb', 'ior', 'mfp', 'blur'], ['scatterAtSurface']);
    return named('subsurface', material({surf: {transmit: 1},
                                         interior: {ior: spec.ior, absorb: spec.absorb,
                                                    mfp: spec.mfp, blur: spec.blur,
                                                    scatterAtSurface: spec.scatterAtSurface}}));
}

//a surface that emits. `emit` is radiance; to think in power and colour,
//multiply them where you call this (sphereLight does).
export function light(spec){
    checkArgs('light', spec, ['emit']);
    return named('light', material({surf: {emit: spec.emit}}));
}

//a glowing gas filling the shape: no surface to cross, and the volume emits
export function glow(spec){
    checkArgs('glow', spec, ['emit']);
    return named('glow', material({surf: {transmit: 1}, interior: {emit: spec.emit}}));
}

//======== the looks =========================================================

//------ opaque ------------------------------------------------------------

//unglazed fired clay: matte with the faintest burnish
export const terracotta = ({diffuse = [0.71, 0.38, 0.26]} = {}) =>
    named('terracotta', gloss({diffuse, gloss: 0.03, roughness: 0.5}));

//soft wide highlight over deep pigment
export const rubber = ({diffuse}) =>
    named('rubber', gloss({diffuse, gloss: 0.04, roughness: 0.6}));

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
    named(name, metal({specular: F0[name], roughness}));

export const gold     = f0Metal('gold');
export const copper   = f0Metal('copper');
export const brass    = f0Metal('brass');
export const bronze   = f0Metal('bronze');
export const silver   = f0Metal('silver');
export const aluminum = f0Metal('aluminum');
export const iron     = f0Metal('iron');
export const chrome   = f0Metal('chrome');


//------ transmissive -------------------------------------------------------
// `tint` is the colour seen through a fixed depth; the depth is absorbFor's
// second argument

//a clear liquid that shows `tint` through one unit of depth
export const liquid = ({tint, ior = 1.33}) =>
    named('liquid', glass({absorb: absorbFor(tint, 1.0), ior}));

export const honey = () =>
    named('honey', liquid({tint: [0.75, 0.45, 0.12], ior: 1.42}));

//colourless with a high index: its colour comes from dispersion, with the
//spectral setting on
export const diamond = ({tint = [1, 1, 1]} = {}) =>
    named('diamond', glass({absorb: absorbFor(tint, 2.0), ior: 2.42}));

//------ subsurface ---------------------------------------------------------
// they differ in mfp (how dense the interior is) and in surface roughness
// (rough reads as wax, smooth as stone)

//polished stone with a deep coloured glow
export const jade = ({tint, mfp = 0.1}) =>
    named('jade', subsurface({absorb: absorbFor(tint, 0.3), ior: 1.5, mfp, blur: 0.8}));

//dense and barely translucent; its index gives it a glaze
export const porcelain = ({tint = [0.94, 0.92, 0.87]} = {}) =>
    named('porcelain', subsurface({absorb: absorbFor(tint, 0.5), ior: 1.5, mfp: 0.02, blur: 1}));

//a rough surface over a scattering interior
export const wax = ({tint, mfp = 0.12}) =>
    named('wax', withSurface(
        subsurface({absorb: absorbFor(tint, 0.5), ior: 1.5, mfp, blur: 0.9}),
        {roughness: 0.45}));

export const milk = ({tint = [0.93, 0.95, 1.0]} = {}) =>
    named('milk', subsurface({absorb: absorbFor(tint, 3.0), ior: 1.35, mfp: 0.03, blur: 1}));

//lightly polished stone that glows a little at thin edges
export const marble = ({tint, mfp = 0.06}) =>
    named('marble', withSurface(
        subsurface({absorb: absorbFor(tint, 1.0), ior: 1.5, mfp, blur: 1}),
        {roughness: 0.08}));
