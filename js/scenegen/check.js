// Checks that catch a mistake in a scene file. Each call (solid(...),
// .intersect(...), knob(...)) checks its own input with take(): an unknown
// key or option, a missing value. Mistakes that need the whole scene, such
// as two things with one name, are caught by checkScene() in emit.js.
//
// Every message has the same form: where, what is wrong, what to write. It
// is thrown at once, so a mistake in a call points at its line of the scene
// file, and the error overlay shows it (js/gui/ErrorOverlay.js). The test is
// render-tests/scenegen/checks.mjs.

// Every mistake in a scene is reported through fail().
export function fail(message){
    throw new Error(message);
}


// Marks a key that must be given.
export const REQUIRED = Symbol('required');

// Read the keys or options of a call. `defaults` lists every one it takes,
// each with its default or REQUIRED. The result has them all.
//
//     const {blend} = take('.intersect()', options, {blend: 0});
export function take(where, given = {}, defaults){
    const takes = Object.keys(defaults);
    const kind  = where.startsWith('.') ? 'option' : 'key';
    if(given === null || typeof given !== 'object' || Array.isArray(given) || given.__knob){
        fail(`${where}: expected {${takes.join(', ')}}`);
    }
    // Read the same data keys we validate. A non-enumerable method such
    // as material.with() must never become an option when copying a record.
    const all = {...defaults};
    for(const key of Object.keys(given)){
        if(!takes.includes(key)) fail(`${where}: no ${kind} '${key}' (it takes: ${takes.join(', ')})`);
        if(given[key] !== undefined) all[key] = given[key];
    }
    for(const key of takes){
        if(all[key] === REQUIRED) fail(`${where}: needs ${key}`);
    }
    return all;
}


// Names the generated GLSL uses itself: the locals of the functions it
// writes (d, d2, d3, ... and q, q2, ... are made as needed) and GLSL
// keywords. A knob or field with one of these names would be hidden inside
// those functions.
const TAKEN = new Set([
    'p', 'n', 'm', 'id', 'ray', 'front',
    'in', 'out', 'inout', 'uniform', 'const', 'void', 'float', 'int', 'bool',
    'true', 'false', 'if', 'else', 'for', 'while', 'do', 'return', 'break',
    'continue', 'discard', 'struct', 'switch', 'case', 'default',
    'sample', 'filter', 'smooth', 'flat', 'patch', 'precise', 'invariant',
    'layout', 'buffer', 'shared', 'coherent', 'volatile', 'restrict',
    'readonly', 'writeonly', 'lowp', 'mediump', 'highp', 'precision',
]);

// Object and control names are prefixed in GLSL. Field names appear verbatim.
export function nameOK(kind, name){
    if(typeof name !== 'string' || !/^[A-Za-z]\w*$/.test(name)){
        fail(`${kind} ${JSON.stringify(name)}: a name is one word of letters, digits and _, starting with a letter`);
    }
    if(kind !== 'field') return;
    if(name.startsWith('ptKnob_')) fail("field: ptKnob_ is reserved for scene controls");
    if(/^[dq]\d*$/.test(name) || name.startsWith('b_')){
        fail(`${kind} '${name}': the generated code uses d, d2, q, q2, b_... for itself. Pick another name.`);
    }
    if(TAKEN.has(name)) fail(`${kind} '${name}': that name is used by the generated code or by GLSL. Pick another name.`);
}
