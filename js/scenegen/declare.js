//-------------------------------------------------
// KNOBS AND FIELDS — what a scene declares by name
//
//   knob('amp', {min: 0, max: 2, value: 0.5})
//       a control in the panel. it is a uniform in the shader, and can be
//       written anywhere a number goes: a shape's parameter, a material's
//       field, a ${...} in glsl`...`. the value here is where it starts;
//       the value saved from the panel is in the scene's settings.js
//
//   field(glsl`float rockHeight(vec3 q){ ... }`, {gradBound, range})
//       a GLSL function of a point, so that one function can drive several
//       things: the same height displaces a rock and colours it. a field that
//       displaces a shape must say how steep and how tall it is (gradBound,
//       range): that cannot be read off its code. it is written into GLSL as
//       ${rockHeight}(q)
//
// both are declared where they are used, anywhere in a scene file or in a
// preset it calls, so they are kept in a list here until scene() collects
// them. the same declaration made twice is one (a scene file is run again each
// time it is edited); two different ones under one name are refused.
//-------------------------------------------------

import {bodyText} from './glsl.js';
import {fail, take, nameOK, REQUIRED} from './check.js';

const declared = [];

//the kinds of control the panel has (js/gui/widgets.js)
const KNOB_TYPES = ['float', 'int', 'bool', 'color', 'vec2'];


export function knob(name, options){
    nameOK('knob', name);
    const o = take(`knob '${name}'`, options, {type: 'float', label: name, min: 0, max: 1, step: 0.01, value: REQUIRED, group: 'scene'});
    if(!KNOB_TYPES.includes(o.type)) fail(`knob '${name}': type is one of ${KNOB_TYPES.join(', ')}, not ${JSON.stringify(o.type)}`);
    //an array is copied: one [r, g, b] may be given to several knobs, and their values must stay apart
    const k = {__knob: true, name, ...o, value: Array.isArray(o.value) ? [...o.value] : o.value};
    declared.push(k);
    return k;
}


//the name is read from the function, unless one is given
export function field(source, options){
    const o = take('field()', options, {name: null, gradBound: null, range: null});
    const body = bodyText(source);
    const name = o.name ?? body.match(/float\s+(\w+)\s*\(\s*vec3\s+q\s*\)/)?.[1];
    if(!name) fail(`field(): cannot find 'float <name>(vec3 q)' in what it was given. Write the function that way, or give {name}.`);
    nameOK('field', name);
    const f = {__field: true, name, body, gradBound: o.gradBound, range: o.range};
    declared.push(f);
    return f;
}


//everything declared since the last call, each name once. called by scene().
//the list is emptied first, so a refusal here leaves nothing behind for the
//next scene
export function collect(){
    const byName = new Map();
    for(const x of declared.splice(0)){
        const kind = x.__knob ? 'knob' : 'field', prev = byName.get(x.name);
        if(!prev){ byName.set(x.name, x); continue; }
        if(!!prev.__knob !== !!x.__knob) fail(`'${x.name}' is both a knob and a field. Rename one.`);
        const differs = Object.keys(x).filter(key => JSON.stringify(x[key]) !== JSON.stringify(prev[key]));
        if(differs.length) fail(`${kind} '${x.name}' is declared twice, with a different ${differs.join(', ')}`);
    }
    const all = [...byName.values()];
    return {knobs: all.filter(x => x.__knob), fields: all.filter(x => x.__field)};
}

//forget everything declared. a scene file that failed before it reached
//scene() left its declarations here, and scripts/gen.mjs runs every scene in
//one process
export function clear(){
    declared.length = 0;
}
