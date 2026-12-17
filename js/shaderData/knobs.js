//-------------------------------------------------
// KNOBS
//-------------------------------------------------
// a knob is one control, written once as data:
//
//     { name, label, type, min, max, step, value, group }
//
// from a list of them this file makes
//     1. the GLSL uniform declarations        knobUniformDecls()
//     2. the uniforms' starting values        knobUniforms()
// (the panel's sliders are made from the same list, in js/UI.js)
//
// type is float | int | bool | color | vec2

import {Vector3} from "../math/index.js";


// the GLSL type of each knob type
export const GLSL_TYPE = {
    float: 'float',
    int:   'int',
    bool:  'bool',
    color: 'vec3',
    vec2:  'vec2',
};


//Scene declarations and engine controls fill in their defaults once,
//before the panel and the shader see them.
export function knobDefaults(name, type = 'float', value){
    return {type, label: name, min: 0, max: 1, step: type === 'int' ? 1 : 0.01, value, group: 'scene'};
}

// a knob's value as the shader wants it
function toUniformValue(k, value){
    switch(k.type){
        case 'color': return new Vector3(value[0], value[1], value[2]);
        case 'vec2':  return {x: value[0], y: value[1]};
        default:      return value;   // float, int, bool
    }
}


// Generated controls keep their public settings key and a separate GLSL
// symbol. Handwritten scenes and engine controls use their original names.
export const uniformName = k => k.uniform ?? k.name;

// 1. the `uniform float name;` lines
function knobUniformDecls(knobs){
    return knobs
        .map(k => `uniform ${GLSL_TYPE[k.type]} ${uniformName(k)};`)
        .join('\n');
}


// 2. uniforms:  { name: value, ... }
function knobUniforms(knobs){
    let uniforms = {};
    for(const k of knobs){
        uniforms[uniformName(k)] = toUniformValue(k, k.value);
    }
    return uniforms;
}


//each knob with its saved value (settings.js), or the value it was declared
//with. a saved value that no longer fits is warned about and not refused: a
//scene must still run after a knob is renamed or changes type, but the value
//it loses should not go without a word
export function sceneKnobs(knobs, saved = {}){
    const fits = (k, v) => {
        const numbers = (n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
        if(k.type === 'int' && !Number.isInteger(v)) return false;
        if(k.type === 'bool') return typeof v === 'boolean';
        if(k.type === 'color') return numbers(3);
        if(k.type === 'vec2') return numbers(2);
        return Number.isFinite(v) && v >= k.min && v <= k.max;
    };
    for(const name of Object.keys(saved)){
        if(!knobs.some(k => k.name === name)){
            console.warn(`settings.js has a value for '${name}', and the scene has no knob of that name. It is ignored, and the next Save to Scene drops it.`);
        }
    }
    return knobs.map(({__knob, ...k}) => {
        const v = Object.hasOwn(saved, k.name) ? saved[k.name] : undefined;
        if(v === undefined) return {...k};
        if(!fits(k, v)){
            console.warn(`settings.js has ${JSON.stringify(v)} for the ${k.type} knob '${k.name}': invalid type or range, so the knob starts at the value it was declared with.`);
            return {...k};
        }
        return {...k, value: Array.isArray(v) ? [...v] : v};
    });
}

export {knobUniformDecls, knobUniforms, toUniformValue};
