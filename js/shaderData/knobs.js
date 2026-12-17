// A knob is one control, written once as data:
//
//     { name, label, type, min, max, step, value, group }
//
// From a list of them this file makes
//     1. the GLSL uniform declarations        knobUniformDecls()
//     2. the uniforms' starting values        knobUniforms()
// js/UI.js makes the panel's sliders from the same list.
//
// type is float | int | bool | color | vec2

import {Vector3} from '../math/index.js';

// The GLSL type of each knob type.
export const GLSL_TYPE = {
    float: 'float',
    int:   'int',
    bool:  'bool',
    color: 'vec3',
    vec2:  'vec2',
};

// Scene declarations and engine controls fill in their defaults once,
// before the panel and the shader see them.
export function knobDefaults(name, type = 'float', value){
    return {type, label: name, min: 0, max: 1, step: type === 'int' ? 1 : 0.01, value, group: 'scene'};
}

// A knob's value in the form the shader takes.
export function toUniformValue(k, value){
    switch(k.type){
        case 'color': return new Vector3(value[0], value[1], value[2]);
        case 'vec2':  return {x: value[0], y: value[1]};
        default:      return value;   // float, int, bool
    }
}

// Generated controls keep their public settings key and a separate GLSL
// symbol. Handwritten scenes and engine controls use the knob's name.
export const uniformName = k => k.uniform ?? k.name;

// 1. The `uniform float name;` lines.
export function knobUniformDecls(knobs){
    return knobs
        .map(k => `uniform ${GLSL_TYPE[k.type]} ${uniformName(k)};`)
        .join('\n');
}

// 2. The uniforms, as { name: value, ... }.
export function knobUniforms(knobs){
    const uniforms = {};
    for(const k of knobs){
        uniforms[uniformName(k)] = toUniformValue(k, k.value);
    }
    return uniforms;
}

// Each knob with its saved value from settings.js, or else the value it is
// declared with. A saved value that does not fit gives a warning and not an
// error: a scene must still run after a knob is renamed or changes type,
// but the lost value should not pass silently.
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
