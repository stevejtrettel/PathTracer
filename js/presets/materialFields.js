//-------------------------------------------------
// Material fields: looks that vary over a surface
//
// Each is a named material like those in materials.js, but some of its
// values are GLSL expressions of q, the object's local point. They are built
// from the noise and pattern functions in glsl/tracer/math/noise.glsl (fbm,
// veins, rings, patches, speckle, drainage, ...).
//
// There are two kinds:
//   one material whose values vary       marble, wood, granite, lava
//   a random choice of two materials     rust over metal, dust on anything
//                                        (see mixMaterial)
//
// q moves with the object, so the pattern does too. A pattern used by
// several values is written into each one; that costs little, since a
// material is evaluated once per hit, not once per march step.
//-------------------------------------------------

import {glsl, choose, absorbFor} from '../scenegen/index.js';
import {matte, gloss, metal, glass, subsurface, gold} from './materials.js';


//a random mix: each hit is material b with probability t, and a otherwise.
//Over many frames the two average in the proportion t, so no weights are
//needed. t is a number, a knob, or a glsl`` expression of q.
export function mixMaterial(a, b, t){
    return choose([glsl`randomFloat() < ${t}`, b], a);
}


//------ stone and wood ----------------------------------------------------

//veined marble: ivory stone, rough slate veins, the polish fading on the veins
export function marbleField({freq = 3.5, polish = 0.25} = {}){
    const v = glsl`veins(q, ${freq}, 4.0)`;
    return gloss({
        name: 'marbleField',
        diffuse:   glsl`mix(vec3(0.93, 0.90, 0.85), vec3(0.25, 0.30, 0.42), ${v})`,
        gloss:     glsl`${polish}*(1.0 - 0.7*${v})`,
        roughness: glsl`sq(mix(0.02, 0.4, ${v}))`,
    });
}

//wood: the tone darkens on the rings, and the dark wood is slightly rougher.
//The log's axis (local y) is offset from the object's centre, like a board
//cut off-centre, so that a surface crosses many rings. With the axis through
//the centre, a sphere's face would sit inside one ring and show no grain.
//Turn the grain with rotate:.
export function woodField({tone = [0.58, 0.34, 0.18]} = {}){
    const r = glsl`rings(q + vec3(1.4, 0.0, 0.5), 2.5, 4.0)`;
    return gloss({
        name: 'woodField',
        diffuse:   glsl`${tone}*mix(1.0, 0.55, ${r})`,
        gloss:     0.06,
        roughness: glsl`sq(mix(0.15, 0.35, ${r}))`,
    });
}

//polished granite: mottled greys with dark flecks
export function graniteField(){
    const grey   = glsl`mix(vec3(0.55, 0.53, 0.50), vec3(0.34, 0.33, 0.36), fbm(6.0*q))`;
    const flecks = glsl`0.8*speckle(q, 24.0, 0.3)`;
    return gloss({
        name: 'graniteField',
        diffuse:   glsl`mix(${grey}, vec3(0.10), ${flecks})`,
        gloss:     0.15,
        roughness: 0.0144,
    });
}

//lapis lazuli: deep blue stone flecked with pyrite. The flecks are the gold
//material itself, mixed in at random.
export function lapisField(){
    const stone = gloss({
        diffuse:   glsl`mix(vec3(0.06, 0.12, 0.42), vec3(0.10, 0.20, 0.55), fbm(5.0*q))`,
        gloss:     0.15,
        roughness: 0.01,
    });
    return mixMaterial(stone, gold({roughness: 0.09}), glsl`0.8*speckle(q, 14.0, 0.12)`);
}

//agate: banded translucent stone. Warped rings set the absorption inside.
export function agateField(){
    const bands = glsl`rings(fieldWarp(q, 0.6) + vec3(0.9, 0.0, 0.4), 3.5, 2.0)`;
    const tint  = glsl`mix(vec3(0.75, 0.45, 0.28), vec3(0.92, 0.86, 0.78), ${bands})`;
    return subsurface({
        name: 'agateField', roughness: 0.0025,
        absorb: glsl`absorbFor(${tint}, 0.35)`, ior: 1.5, meanFreePath: 0.08, scatter: 1.0,
    });
}


//------ metal ---------------------------------------------------------------

//damascus steel: folded bands of two steels (damascusBands, noise.glsl)
export function damascusField(){
    const band = glsl`damascusBands(q)`;
    return metal({
        name: 'damascusField',
        specular:  glsl`mix(vec3(0.35, 0.36, 0.38), vec3(0.62, 0.63, 0.66), ${band})`,
        roughness: glsl`sq(mix(0.12, 0.3, ${band}))`,
    });
}

//weathered metal: patches of matte rust over the base metal. `metal` is any
//surface material; weathering is 0 for none and 1 for rust everywhere.
export function rustField({metal: base, weathering}){
    const rust = gloss({
        diffuse:   glsl`mix(vec3(0.58, 0.26, 0.09), vec3(0.32, 0.13, 0.05), fbm(9.0*q))`,
        gloss:     0.02,
        roughness: 0.36,
    });
    return mixMaterial(base, rust, glsl`patches(q, 4.0, ${weathering})`);
}

//verdigris on copper or bronze: the same as rust, with a green crust
export function patinaField({metal: base, weathering}){
    const verdigris = gloss({
        diffuse:   glsl`mix(vec3(0.32, 0.72, 0.58), vec3(0.19, 0.52, 0.44), fbm(7.0*q))`,
        gloss:     0.03,
        roughness: 0.25,
    });
    return mixMaterial(base, verdigris, glsl`patches(q + vec3(3.7), 4.5, ${weathering})`);
}


//------ glowing and clear ---------------------------------------------------

//lava: plates of cooled crust, with molten light in the cracks between them
export function lavaField({heat}){
    const cracks = glsl`smoothstep(0.25, 0.05, worleyEdge(q, 3.0))`;
    const molten = glsl`mix(vec3(1.0, 0.15, 0.0), vec3(1.0, 0.55, 0.05), fbm(6.0*q))`;
    return gloss({
        name: 'lavaField', diffuse: [0.09, 0.08, 0.08], gloss: 0.03, roughness: 0.25,
        emit: glsl`${heat}*${cracks}*${molten}`,
    });
}

//smudged glass: fingerprints and haze, which change only the roughness
export function smudgeField({ior}){
    return glass({
        name: 'smudgeField', absorb: [0.0, 0.0, 0.0], ior,
        roughness: glsl`sq(0.35*patches(q, 6.0, 0.35))`,
    });
}


//------ on top of any base --------------------------------------------------

//dust settled on the upward faces of any base; amount is 0 to 1
export function dustField({base, amount}){
    const dust = matte({diffuse: [0.52, 0.48, 0.42]});
    return mixMaterial(base, dust, glsl`${amount}*drainage(q, 1.0, -1.0)`);
}

//snow cap: dense scattering snow settled on the top of any base
export function snowCapField({base, amount}){
    const snow = subsurface({absorb: absorbFor([0.94, 0.92, 0.87], 0.5), ior: 1.5, meanFreePath: 0.02, scatter: 1});
    return mixMaterial(base, snow, glsl`${amount}*drainage(q, 0.9, -0.3)`);
}

//lichen: two crusts at different scales over any base
export function lichenField({base}){
    const sage  = gloss({diffuse: [0.55, 0.62, 0.42], gloss: 0.02, roughness: 0.49});
    const ochre = gloss({diffuse: [0.75, 0.55, 0.25], gloss: 0.02, roughness: 0.49});
    return mixMaterial(
        mixMaterial(base, sage, glsl`patches(q, 5.0, 0.35)`),
        ochre, glsl`0.7*patches(q + vec3(8.1), 9.0, 0.2)`);
}

//planet: glossy ocean, matte continents, polar ice. radius is the sphere's
//radius, and the pattern is laid out in units of it.
export function planetField({radius = 1.0} = {}){
    const u = glsl`(q/${radius})`;
    const ocean = gloss({diffuse: [0.03, 0.10, 0.22], gloss: 0.08, roughness: 0.0004});
    const land  = matte({diffuse: glsl`mix(vec3(0.20, 0.30, 0.12), vec3(0.45, 0.36, 0.22), fbm(6.0*${u}))`});
    const ice   = matte({diffuse: [0.92, 0.92, 0.92]});
    const continents = glsl`smoothstep(0.48, 0.53, fbm(2.2*${u} + vec3(7.7)))`;
    const poles      = glsl`smoothstep(0.68, 0.8, abs(${u}.y) + 0.08*fbm(5.0*${u}))`;
    return mixMaterial(mixMaterial(ocean, land, continents), ice, poles);
}
