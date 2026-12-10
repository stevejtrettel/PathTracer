//-------------------------------------------------
// THE glsl`` TAG — authored GLSL inside a scene description
//
// A fragment is inert until the emitter resolves it. Interpolations are how
// authored code references scene values: a Knob resolves to its uniform name,
// a Field to its function name, a number to a formatted literal. Interpolation
// is REQUIRED for fields (the emitter needs the dependency); knobs may also be
// referenced by bare name, since they are global uniforms either way.
//
// Also home to the two rules every authored BODY goes through: bodyText
// (resolve + dedent) and qLine (provide q only when the body reads it).
//-------------------------------------------------

import {fnum, fvec2, fvec3, fvec4, dedent} from './fmt.js';


export function glsl(strings, ...values){
    return {__glsl: true, strings, values};
}

export function isGlsl(x){
    return !!(x && x.__glsl === true);
}


//any interpolatable value, as GLSL text. Also the formatter for the values of
//a material bundle's fields (emit.js) — one rule for what a "value" is.
//
//A single-key object is a NAMED value: `${{latticeHalf}}` (JS shorthand)
//emits `/*latticeHalf*/vec3(...)`, so folded constants keep their meaning
//in the generated code.
export function valueText(v){
    if(typeof v === 'number') return fnum(v);
    if(Array.isArray(v))      return fvec3(v);
    if(v && v.__knob)         return v.name;
    if(v && v.__field)        return v.name;
    if(v && v.__expr)         return v.text;      //expression mirrors (absorbFor)
    if(isGlsl(v))             return resolveGlsl(v);
    if(v && typeof v === 'object' && Object.keys(v).length === 1){
        const key = Object.keys(v)[0];
        return `/*${key}*/` + valueText(v[key]);
    }
    throw new Error(`scenegen: cannot interpolate ${JSON.stringify(v)} into glsl\`\` — `
        + `use knobs, fields, numbers, [x,y,z] vectors, named values ({name: value}), `
        + `or nested glsl\`\` fragments`);
}

export function resolveGlsl(frag){
    let out = frag.strings[0];
    for(let i = 0; i < frag.values.length; i++){
        out += valueText(frag.values[i]) + frag.strings[i + 1];
    }
    return out;
}


//a value filling a slot of GLSL type `type`: a knob is its uniform's name
//(an int knob in a float slot is cast), a glsl`` fragment is its text, and a
//number or an array is a literal. A knob that cannot fill the slot is an
//error here, where it can be named, and not later in the shader.
const KNOB_GLSL = {float: 'float', int: 'int', bool: 'bool', color: 'vec3', vec2: 'vec2'};

export function lit(type, v){
    if(v && v.__knob){
        const kt = KNOB_GLSL[v.type];
        if(kt === type) return v.name;
        if(type === 'float' && kt === 'int') return `float(${v.name})`;
        throw new Error(`scenegen: the ${v.type} knob '${v.name}' cannot fill a ${type} slot`);
    }
    if(v && typeof v === 'object' && !Array.isArray(v)) return valueText(v);   //a fragment, or a named value
    if(type === 'int')  return String(v);
    if(type === 'vec2') return fvec2(v);
    if(type === 'vec3') return fvec3(v);
    if(type === 'vec4') return fvec4(v);
    return fnum(v);
}

//a float slot
export const F = (v) => lit('float', v);

//a position: all numbers make one vec3 literal; a knob or a fragment among
//them is written in place; a whole position may also be one fragment
export function vec(at){
    if(isGlsl(at)) return `(${resolveGlsl(at)})`;
    if(at.every(x => typeof x === 'number')) return fvec3(at);
    return `vec3(${at.map(F).join(', ')})`;
}

export const isOrigin = (at) => Array.isArray(at) && at.every(x => x === 0);

//a point p, seen from something placed at P (text, or null for the origin),
//turned by `rotate` and sized by `scale`: undo the position, then the
//rotation (v*M applies M's inverse), then the scale. scale is one number or
//[sx, sy, sz]
export function localPoint(p, P, {rotate = null, scale = null} = {}){
    let q = P ? `${p} - ${P}` : p;
    if(rotate) q = `(${q}) * rot3AxisAngle(normalize(${fvec3(rotate.axis)}), ${F(rotate.angle)})`;
    if(scale)  q = `(${q}) / ${typeof scale === 'number' ? fnum(scale) : fvec3(scale)}`;
    return q;
}

//a distance measured in a scaled frame is a true one once multiplied by the
//smallest scale: it never overestimates
export const smallestScale = (scale) => fnum(typeof scale === 'number' ? scale : Math.min(...scale));


//an authored glsl`` body (or a raw string from a ?raw import), dedented
export function bodyText(x){
    if(isGlsl(x)) return dedent(resolveGlsl(x));
    if(typeof x === 'string') return dedent(x);
    throw new Error(`scenegen: expected a glsl\`\` fragment or raw source string`);
}

//the local-point line of an emitted wrapper, only when the body reads q. The
//caller supplies the local-point EXPRESSION, because the right frame depends
//on the slot (docs/generator.md §2.7): a bound encloses in the placement frame
//(p - <NAME>_P), but a transformed object's material textures in the object's
//own frame (toLocal_<name>(p)), matching the frame its sdf sees.
export function qLine(body, localExpr){
    return /\bq\b/.test(body) ? `    vec3 q = ${localExpr};\n` : '';
}
