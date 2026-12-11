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
//     3. what gets saved to settings.js       serializeValues(), serializeUiParams()
// (the panel's sliders are made from the same list, in js/UI.js)
//
// type is float | int | bool | color | vec2

import {Vector3} from "../math/index.js";


// the GLSL type of each knob type
const GLSL_TYPE = {
    float: 'float',
    int:   'int',
    bool:  'bool',
    color: 'vec3',
    vec2:  'vec2',
};


// fill in what a knob leaves out, so it can be as short as {name, value}
function normalize(knob){
    return {
        type:  knob.type  ?? 'float',
        name:  knob.name,
        label: knob.label ?? knob.name,
        min:   knob.min   ?? 0,
        max:   knob.max   ?? 1,
        step:  knob.step  ?? 0.001,
        value: knob.value,
        group: knob.group ?? 'scene',
    };
}


// a knob's value as the shader wants it
function toUniformValue(k, value){
    switch(k.type){
        case 'color': return new Vector3(value[0], value[1], value[2]);
        case 'vec2':  return {x: value[0], y: value[1]};
        default:      return value;   // float, int, bool
    }
}


// 1. the `uniform float name;` lines
function knobUniformDecls(knobs){
    return knobs
        .map(normalize)
        .map(k => `uniform ${GLSL_TYPE[k.type]} ${k.name};`)
        .join('\n');
}


// 2. uniforms:  { name: value, ... }
function knobUniforms(knobs){
    let uniforms = {};
    for(let knob of knobs){
        let k = normalize(knob);
        uniforms[k.name] = toUniformValue(k, k.value);
    }
    return uniforms;
}


// the same knobs with values from a {name: value} map (a scene's
// settings.uiParams). a knob the map leaves out keeps its own value
function withValues(knobs, valueMap){
    return knobs.map(k => ({...k, value: valueMap?.[k.name] ?? k.value}));
}


// a knob's current value, written as JavaScript
function serializedValue(k, values){
    let v = values[k.name] ?? k.value;
    return Array.isArray(v) ? `[${v.join(', ')}]` : v;
}


// 3a. settings.js: the engine's knobs, as the `uiParams` block
function serializeUiParams(knobs, values){
    let rows = knobs.map(normalize).map(k => `    ${k.name}: ${serializedValue(k, values)},`);
    return `let uiParams = {\n${rows.join('\n')}\n}\n\nexport {uiParams};`;
}


// 3b. settings.js: the scene's knobs, as the `values` block. it holds the
// current value of every knob and nothing else: a knob's label, range and
// type are in scene.js
function serializeValues(knobs, values){
    let rows = knobs.map(normalize).map(k => `    ${k.name}: ${serializedValue(k, values)},`);
    return `export const values = {\n${rows.join('\n')}\n};`;
}


export {knobUniformDecls, knobUniforms, serializeValues, withValues, serializeUiParams, toUniformValue};
