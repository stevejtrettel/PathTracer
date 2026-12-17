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
// A scene collects the declarations its objects use. Keep the original
// declaration order for the panel and for fields that call other fields.
//-------------------------------------------------

import {knobDefaults, GLSL_TYPE} from '../shaderData/knobs.js';
import {bodyText} from './glsl.js';
import {definitions} from './readGLSL.js';
import {fail, take, nameOK, REQUIRED} from './check.js';

export const inputs = Symbol('scenegen inputs');
const order = Symbol('declaration order');
let nextOrder = 0;

//the kinds of control the panel has (js/gui/widgets.js)
const KNOB_TYPES = Object.keys(GLSL_TYPE);


export function knob(name, options){
    nameOK('knob', name);
    const o = take(`knob '${name}'`, options, {...knobDefaults(name, options?.type, REQUIRED), choices: undefined});
    if(o.choices !== undefined){
        if(o.type !== 'int' || !Array.isArray(o.choices) || !o.choices.length ||
            !o.choices.every(x => typeof x === 'string' && x.trim()) ||
            !Number.isInteger(o.min) || o.max !== o.min + o.choices.length - 1 ||
            o.step !== 1 || o.value < o.min || o.value > o.max){
            fail(`knob '${name}': choices need one label per integer from min to max and a value in range`);
        }
        o.choices = [...o.choices];
    }
    if(!KNOB_TYPES.includes(o.type)) fail(`knob '${name}': type is one of ${KNOB_TYPES.join(', ')}, not ${JSON.stringify(o.type)}`);
    const v = o.value;
    const size = o.type === 'color' ? 3 : 2;
    const vector = o.type === 'color' || o.type === 'vec2';
    if(vector && (!Array.isArray(v) || v.length !== size || !v.every(Number.isFinite))){
        fail(`knob '${name}': a ${o.type} value needs an array of ${size} numbers.`);
    }
    if(o.type === 'bool' && typeof v !== 'boolean') fail(`knob '${name}': a bool value must be true or false.`);
    if(o.type === 'int' && !Number.isInteger(v)) fail(`knob '${name}': an int value must be a whole number.`);
    if(o.type === 'float' && !Number.isFinite(v)) fail(`knob '${name}': a float value must be a finite number.`);
    //an array is copied: one [r, g, b] may be given to several knobs, and their values must stay apart
    const k = {__knob: true, name, uniform: `ptKnob_${name}`, ...o, value: Array.isArray(o.value) ? [...o.value] : o.value};
    k[order] = nextOrder++;
    return k;
}


//the name is read from the function, unless one is given
export function field(source, options){
    const o = take('field()', options, {name: null, gradBound: null, range: null});
    const body = bodyText(source);
    const name = o.name ?? definitions(body).find(fn =>
        fn.type === 'float' && fn.args.length === 1 && fn.args[0] === 'vec3 q'
    )?.name;
    if(!name) fail("field(): expected 'float <name>(vec3 q)' or an explicit {name}.");
    return declareField(source, body, name, 'float', [], o);
}

// A recipe has one RGB entry point. Named scalar and color arguments become its controls.
export function colorField(source, {local}){
    const body = bodyText(source);
    const functions = definitions(body).filter(fn =>
        fn.type === 'vec3' && /^vec3 \w+$/.test(fn.args[0]) &&
        fn.args.slice(1).every(arg => /^(float|vec3) \w+$/.test(arg))
    );
    if(functions.length !== 1) fail('proceduralColor(): expected one vec3 function taking vec3 q followed by optional float or vec3 arguments');
    const {name, args} = functions[0];
    const parameters = args.slice(1).map(arg => {
        const [type, name] = arg.split(' ');
        return {type, name};
    });
    // The shared library already supplies the body of each built-in recipe.
    if(!local) return {__field: true, name, type: 'vec3', parameters};
    return declareField(source, body, name, 'vec3', parameters, {gradBound: null, range: null});
}

function declareField(source, body, name, type, parameters, o){
    nameOK('field', name);
    const f = {__field: true, name, type, parameters, body, gradBound: o.gradBound, range: o.range};
    f[order] = nextOrder++;
    f[inputs] = dependencies([source, o.gradBound]);
    return f;
}


// Some constructors turn their arguments into strings or close over them.
// Save the declarations before those references disappear.
export function dependencies(value){
    const seen = new Set(), found = [];
    function visit(x){
        if(!x || typeof x !== 'object' || seen.has(x)) return;
        seen.add(x);
        if(x.__shapeSource || x.__knob){ found.push(x); return; }
        if(x.__field && !x.body) return;
        if(x.__field) found.push(x);
        if(x[inputs]) x[inputs].forEach(visit);
        else if(x.__glsl) x.values.forEach(visit);
        else Object.values(x).forEach(visit);
    }
    visit(value);
    return found;
}

// Two presets may supply the same declaration. Only conflicting uses of a
// name within this scene are errors.
export function collect(scene){
    const byName = new Map();
    const sources = new Set(), shapes = new Set();
    for(const x of dependencies(scene)){
        if(x.__shapeSource){
            if(sources.has(x.src)) continue;
            for(const name of x.names){
                if(shapes.has(name)) fail(`Local shape '${name}Distance' is defined twice.`);
                shapes.add(name);
            }
            sources.add(x.src);
            continue;
        }
        const kind = x.__knob ? 'knob' : 'field', prev = byName.get(x.name);
        if(!prev){ byName.set(x.name, x); continue; }
        if(!!prev.__knob !== !!x.__knob) fail(`'${x.name}' is both a knob and a field. Rename one.`);
        const differs = Object.keys(x).filter(key => JSON.stringify(x[key]) !== JSON.stringify(prev[key]));
        if(differs.length) fail(`${kind} '${x.name}' is declared twice, with a different ${differs.join(', ')}`);
    }
    const all = [...byName.values()].sort((a, b) => a[order] - b[order]);
    return {sources: [...sources], knobs: all.filter(x => x.__knob), fields: all.filter(x => x.__field)};
}
