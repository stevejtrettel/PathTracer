//-------------------------------------------------
// MATERIAL FIELDS — looks that vary over the surface
//
// Each is a preset like any other named material (js/presets/materials.js):
// a function returning a bundle. What makes it a FIELD is that some of its
// values are GLSL expressions of the object's local point q, built from the
// noise and pattern functions in glsl/tracer/3Materials/fields.glsl (fbm,
// veins, rings, patches, speckle, drainage, ...). Those are math, so they
// stay in GLSL; everything that says what the MATERIAL is lives here.
//
// Two kinds:
//   smooth      one material whose values vary (marble, wood, granite, lava)
//   stochastic  a per-ray choice between two materials, the mask being the
//               probability (rust over metal, dust on anything) — accumulation
//               converges the edge smoothly, with no weights. See mixMaterial.
//
// q is the object's own local point, so the pattern rides the object. A
// repeated sub-expression (the veining, read by three values) is written out
// each time: it is evaluated once per hit, not once per march step.
//-------------------------------------------------

import {glsl, choose, withSurface, named} from '../scenegen/index.js';
import {matte, gloss, metal, glass, subsurface, gold, porcelain} from './materials.js';


//the stochastic blend: the hit is material b with probability t, else a. The
//probability IS the coverage fraction, so the mix is energy-correct with no
//weights. t is a number, a knob, or a glsl`` expression of q (a pattern mask).
export function mixMaterial(a, b, t){
    return choose([glsl`randomFloat() < ${t}`, b], a);
}


//------ stone and wood ----------------------------------------------------

//veined marble: ivory stone, rough slate veins, the polish fading on the veins
export function marbleField({freq = 3.5, polish = 0.25} = {}){
    const v = glsl`veins(q, ${freq}, 4.0)`;
    return named('marbleField', gloss({
        diffuse:   glsl`mix(vec3(0.93, 0.90, 0.85), vec3(0.25, 0.30, 0.42), ${v})`,
        gloss:     glsl`${polish}*(1.0 - 0.7*${v})`,
        roughness: glsl`mix(0.02, 0.4, ${v})`,
    }));
}

//wood: ring-darkened tone, late wood slightly rougher. The log axis (local y)
//is OFFSET from the object's centre — like a board cut off-centre from the log
//— so any surface sweeps ACROSS the ring shells; a centred axis leaves a
//sphere's face inside one band: no grain. Reorient the grain with rotate:.
export function woodField({tone = [0.58, 0.34, 0.18]} = {}){
    const r = glsl`rings(q + vec3(1.4, 0.0, 0.5), 2.5, 4.0)`;
    return named('woodField', gloss({
        diffuse:   glsl`${tone}*mix(1.0, 0.55, ${r})`,
        gloss:     0.06,
        roughness: glsl`mix(0.15, 0.35, ${r})`,
    }));
}

//polished granite: mottled greys with dark flecks
export function graniteField(){
    return named('graniteField', gloss({
        diffuse:   glsl`mix(mix(vec3(0.55, 0.53, 0.50), vec3(0.34, 0.33, 0.36), fbm(6.0*q)), vec3(0.10), 0.8*speckle(q, 24.0, 0.3))`,
        gloss:     0.15,
        roughness: 0.12,
    }));
}

//lapis lazuli: deep blue stone flecked with pyrite — the speckle picks REAL
//gold, through the stochastic mix
export function lapisField(){
    const stone = gloss({
        diffuse:   glsl`mix(vec3(0.06, 0.12, 0.42), vec3(0.10, 0.20, 0.55), fbm(5.0*q))`,
        gloss:     0.15,
        roughness: 0.1,
    });
    return mixMaterial(stone, gold({roughness: 0.3}), glsl`0.8*speckle(q, 14.0, 0.12)`);
}

//agate: banded translucent stone — warped rings driving the INTERIOR absorb
export function agateField(){
    const tint = glsl`mix(vec3(0.75, 0.45, 0.28), vec3(0.92, 0.86, 0.78), rings(fieldWarp(q, 0.6) + vec3(0.9, 0.0, 0.4), 3.5, 2.0))`;
    return named('agateField', withSurface(
        subsurface({absorb: glsl`absorbFor(${tint}, 0.35)`, ior: 1.5, mfp: 0.08, blur: 1.0}),
        {roughness: 0.05}));
}


//------ metal ---------------------------------------------------------------

//damascus steel: forge-folded bands of two steels (damascusBands, fields.glsl)
export function damascusField(){
    const band = glsl`damascusBands(q)`;
    return named('damascusField', metal({
        specular:  glsl`mix(vec3(0.35, 0.36, 0.38), vec3(0.62, 0.63, 0.66), ${band})`,
        roughness: glsl`mix(0.12, 0.3, ${band})`,
    }));
}

//weathered metal: a warm matte rust crust eats the base metal. `metal` is any
//surface material; weathering 0 = none, 1 = everywhere
export function rustField({metal: base, weathering}){
    const rust = gloss({
        diffuse:   glsl`mix(vec3(0.58, 0.26, 0.09), vec3(0.32, 0.13, 0.05), fbm(9.0*q))`,
        gloss:     0.02,
        roughness: 0.6,
    });
    return mixMaterial(base, rust, glsl`patches(q, 4.0, ${weathering})`);
}

//verdigris on copper or bronze — the same skeleton, a colder crust
export function patinaField({metal: base, weathering}){
    const verdigris = gloss({
        diffuse:   glsl`mix(vec3(0.32, 0.72, 0.58), vec3(0.19, 0.52, 0.44), fbm(7.0*q))`,
        gloss:     0.03,
        roughness: 0.5,
    });
    return mixMaterial(base, verdigris, glsl`patches(q + vec3(3.7), 4.5, ${weathering})`);
}


//------ glowing and clear ---------------------------------------------------

//lava: cooled crust plates with molten light in the cracks — emission varying
//over the surface
export function lavaField({heat}){
    return named('lavaField', withSurface(
        gloss({diffuse: [0.09, 0.08, 0.08], gloss: 0.03, roughness: 0.5}),
        {emit: glsl`${heat}*smoothstep(0.25, 0.05, worleyEdge(q, 3.0))*mix(vec3(1.0, 0.15, 0.0), vec3(1.0, 0.55, 0.05), fbm(6.0*q))`}));
}

//smudged glass: fingerprints and haze modulating ONLY the roughness
export function smudgeField({ior}){
    return named('smudgeField', withSurface(
        glass({absorb: [0.0, 0.0, 0.0], ior}),
        {roughness: glsl`0.35*patches(q, 6.0, 0.35)`}));
}


//------ on top of any base --------------------------------------------------

//dust settling on upward faces (amount 0-1); works on any base
export function dustField({base, amount}){
    return mixMaterial(base, matte({diffuse: [0.52, 0.48, 0.42]}), glsl`${amount}*drainage(q, 1.0, -1.0)`);
}

//snow cap: porcelain snow settling on the top of any base
export function snowCapField({base, amount}){
    return mixMaterial(base, porcelain(), glsl`${amount}*drainage(q, 0.9, -0.3)`);
}

//lichen: two crusts at different scales over any base
export function lichenField({base}){
    const sage  = gloss({diffuse: [0.55, 0.62, 0.42], gloss: 0.02, roughness: 0.7});
    const ochre = gloss({diffuse: [0.75, 0.55, 0.25], gloss: 0.02, roughness: 0.7});
    return mixMaterial(
        mixMaterial(base, sage, glsl`patches(q, 5.0, 0.35)`),
        ochre, glsl`0.7*patches(q + vec3(8.1), 9.0, 0.2)`);
}

//planet: glossy ocean, matte continents, polar ice. radius is the sphere's, so
//the pattern is laid out in units of it
export function planetField({radius = 1.0} = {}){
    const u = glsl`(q/${radius})`;
    const ocean = gloss({diffuse: [0.03, 0.10, 0.22], gloss: 0.08, roughness: 0.02});
    const land  = matte({diffuse: glsl`mix(vec3(0.20, 0.30, 0.12), vec3(0.45, 0.36, 0.22), fbm(6.0*${u}))`});
    const ice   = matte({diffuse: [0.92, 0.92, 0.92]});
    return mixMaterial(
        mixMaterial(ocean, land, glsl`smoothstep(0.48, 0.53, fbm(2.2*${u} + vec3(7.7)))`),
        ice, glsl`smoothstep(0.68, 0.8, abs(${u}.y) + 0.08*fbm(5.0*${u}))`);
}
