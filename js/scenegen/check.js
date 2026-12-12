//-------------------------------------------------
// CHECKS — catching a mistake in a scene file
//
// a mistake is caught by whichever part is first to know about it:
//
//   when you call something     solid(...), .intersect(...), knob(...): a key or
//                               an option it does not have, a value missing.
//                               each checks its own input, with take()
//   a fact a shape carries      `exact` (false once displaced) and `endless`
//                               (a variety not yet clipped): set by the method
//                               that causes it, read by the one that cares
//                               (shapes.js)
//   when the scene is put       two things with one name, a nested object in
//   together                    the wrong place: checkScene() in emit.js
//
// every message has the same form: where, what is wrong, what to write. it is
// thrown at once, so for the first kind the error points at the line of the
// scene file. the on-screen error box shows it (js/gui/ErrorOverlay.js).
//
// the test is render-tests/scenegen/checks.mjs: each mistake once, with the
// message it must give.
//-------------------------------------------------


//the one way a mistake in a scene is reported
export function fail(message){
    throw new Error(message);
}


//the value for a key that must be given
export const REQUIRED = Symbol('required');

//read the keys or options of something. `defaults` lists every one it takes,
//each with its default, or REQUIRED. what comes back has them all
//
//    const {at, blend} = take('.intersect()', options, {at: [0, 0, 0], blend: 0});
export function take(where, given = {}, defaults){
    const takes = Object.keys(defaults);
    const kind  = where.startsWith('.') ? 'option' : 'key';
    if(given === null || typeof given !== 'object' || Array.isArray(given) || given.__knob){
        fail(`${where}: expected {${takes.join(', ')}}`);
    }
    for(const key of Object.keys(given)){
        if(!takes.includes(key)) fail(`${where}: no ${kind} '${key}' (it takes: ${takes.join(', ')})`);
    }
    const all = {...defaults};
    for(const key of takes){
        if(given[key] !== undefined) all[key] = given[key];
        if(all[key] === REQUIRED) fail(`${where}: needs ${key}`);
    }
    return all;
}


//the names generated GLSL uses for itself: the locals of the functions it
//writes (d, d2, d3, ... and q, q2, ... are made as needed), and GLSL's own
//words. a knob or a field with one of these names would be silently hidden
//inside those functions
const TAKEN = new Set([
    'p', 'n', 'm', 'id', 'ray', 'front',
    'in', 'out', 'inout', 'uniform', 'const', 'void', 'float', 'int', 'bool',
    'true', 'false', 'if', 'else', 'for', 'while', 'do', 'return', 'break',
    'continue', 'discard', 'struct', 'switch', 'case', 'default',
    'sample', 'filter', 'smooth', 'flat', 'patch', 'precise', 'invariant',
    'layout', 'buffer', 'shared', 'coherent', 'volatile', 'restrict',
    'readonly', 'writeonly', 'lowp', 'mediump', 'highp', 'precision',
]);

//a name must be a plain word, and one the generated code does not use itself
export function nameOK(kind, name){
    if(typeof name !== 'string' || !/^[A-Za-z]\w*$/.test(name)){
        fail(`${kind} ${JSON.stringify(name)}: a name is one word of letters, digits and _, starting with a letter`);
    }
    if(/^[dq]\d*$/.test(name) || name.startsWith('b_')){
        fail(`${kind} '${name}': the generated code uses d, d2, q, q2, b_... for itself. Pick another name.`);
    }
    if(TAKEN.has(name)) fail(`${kind} '${name}': that name is used by the generated code or by GLSL. Pick another name.`);
}
