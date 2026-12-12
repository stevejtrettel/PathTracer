//-------------------------------------------------
// GLSL TEXT
//
// everything that turns something from a scene file into GLSL text:
//
//   glsl`...`            GLSL written in a scene file. it stays as it is until
//                        the scene is written; a ${value} in it is filled then
//   lit(type, value)     a value as the text that fills a slot of that type.
//                        the one rule for what a value is: a number, an array,
//                        a knob, a field, a glsl`` fragment, or a named value
//   vec, rotatePoint, scalePoint    positions and changes of coordinates
//   factor               brackets round an expression only where it needs them
//   indent, dedent       laying text out
//-------------------------------------------------

import {GLSL_TYPE} from '../shaderData/knobs.js';
import {fail} from './check.js';


//-------------------------------------------------
// numbers
//-------------------------------------------------

//a float. a whole number is written X.0. anything else is the shortest
//decimal that gives the same float32, which is what the GPU computes with:
//0.1 + 0.2 is written 0.3
export function fnum(x){
    if(typeof x !== 'number' || !Number.isFinite(x)) fail(`expected a number, got ${JSON.stringify(x)}`);
    if(Number.isInteger(x)){
        const s = String(x);
        if(s.includes('e')) fail(`${x} is too large to write as a plain number. Write it as glsl\`...\`.`);
        return `${s}.0`;
    }
    const f = Math.fround(x);
    for(let digits = 1; digits <= 17; digits++){
        const s = x.toPrecision(digits);
        if(s.includes('e')) continue;      //few digits of a large number: keep adding
        if(Math.fround(Number(s)) === f) return s;
    }
    fail(`${x} has no plain decimal form. Write it as glsl\`...\`.`);
}

//a vector of n numbers. one whose parts are all equal is written with one: vec3(0.9)
function fvec(n, v){
    if(!Array.isArray(v) || v.length !== n) fail(`expected ${n} numbers [${'xyzw'.slice(0, n).split('').join(', ')}], got ${JSON.stringify(v)}`);
    if(v.every(x => x === v[0])) return `vec${n}(${fnum(v[0])})`;
    return `vec${n}(${v.map(fnum).join(', ')})`;
}


//-------------------------------------------------
// glsl`...` and values
//-------------------------------------------------

export function glsl(strings, ...values){
    return {__glsl: true, strings, values};
}

export const isGlsl = (x) => !!(x && x.__glsl === true);

//a fragment as text, each ${value} filled in
export function resolveGlsl(frag){
    let text = frag.strings[0];
    for(let i = 0; i < frag.values.length; i++){
        text += lit(null, frag.values[i]) + frag.strings[i + 1];
    }
    return text;
}

// Blank comments and member names while preserving character positions.
// A 'q' left in this copy can be referenced in the original by its offset.
export function bareCode(text){
    const blank = match => ' '.repeat(match.length);
    return text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, blank)
               .replace(/\.\s*[A-Za-z_]\w*/g, blank);
}

//a GLSL body written in a scene (or the text of a file imported with ?raw),
//with the indentation it has in the scene file removed
export function bodyText(x){
    if(isGlsl(x)) return dedent(resolveGlsl(x));
    if(typeof x === 'string') return dedent(x);
    fail(`expected glsl\`...\` or the text of a GLSL file, got ${JSON.stringify(x)}`);
}

//a value as the text that fills a slot of GLSL type `type`. with no type
//(a ${value} inside glsl`...`) it is written as what it is.
//
//   a number or an array      a literal
//   a knob                    its uniform's name. it must fit the slot; a
//                             whole-number knob in a float slot is cast
//   a field                   its function's name
//   glsl`...`                 its text
//   {name: value}             the value, with its name as a comment in front:
//                             ${{latticeHalf}} writes /*latticeHalf*/vec3(...)
export function lit(type, v){
    if(typeof v === 'number' || Array.isArray(v)){
        const as = type ?? (Array.isArray(v) ? `vec${v.length}` : 'float');
        if(as === 'int'){
            if(!Number.isInteger(v)) fail(`expected a whole number, got ${JSON.stringify(v)}`);
            return String(v);
        }
        if(as === 'float') return fnum(v);
        if(!/^vec[234]$/.test(as)) fail(`cannot write ${JSON.stringify(v)} as a ${as}`);
        return fvec(Number(as[3]), v);
    }
    if(v && v.__knob){
        const kt = GLSL_TYPE[v.type];
        if(!type || kt === type) return v.name;
        if(type === 'float' && kt === 'int') return `float(${v.name})`;
        fail(`the ${v.type} knob '${v.name}' cannot fill a ${type} slot`);
    }
    if(v && v.__field) return v.name;
    if(isGlsl(v))      return resolveGlsl(v);
    if(v && typeof v === 'object' && Object.keys(v).length === 1){
        const key = Object.keys(v)[0];
        return `/*${key}*/` + lit(type, v[key]);
    }
    fail(`cannot write ${JSON.stringify(v)} as GLSL. A value is a number, an array of numbers, a knob, `
       + `a field, glsl\`...\`, or a named value {name: value}.`);
}

//a float slot
export const F = (v) => lit('float', v);


//-------------------------------------------------
// positions
//-------------------------------------------------

//an expression ready to be multiplied or divided: in brackets only if it
//needs them, which is when it has a + or - (or a comparison, or ?:) outside
//every bracket of its own. `p - A_P` does; `ballDistance(q, 1.0)` does not
export function factor(text){
    let depth = 0;
    for(const c of text){
        if(c === '(' || c === '[') depth++;
        else if(c === ')' || c === ']') depth--;
        else if(depth === 0 && '+-?:<>=&|'.includes(c)) return `(${text})`;
    }
    return text;
}

//a position: all numbers make one vec3 literal; a knob or a fragment among
//them is written in place; a whole position may also be one fragment
export function vec(at, where){
    if(isGlsl(at)) return `(${resolveGlsl(at)})`;
    if(!Array.isArray(at) || at.length !== 3) fail(`${where}: at is [x, y, z], not ${JSON.stringify(at)}`);
    if(at.every(x => typeof x === 'number')) return fvec(3, at);
    return `vec3(${at.map(F).join(', ')})`;
}

export const isOrigin = (at) => Array.isArray(at) && at.every(x => x === 0);

// Look up a shape in its own frame. Multiplying a row vector by a
// rotation matrix applies the inverse rotation. Angles are in degrees.
export function rotatePoint(p, axis, angle){
    if(!Array.isArray(axis) || axis.length !== 3 || !axis.every(Number.isFinite) || isOrigin(axis)){
        fail('rotation needs a nonzero axis [x, y, z]');
    }
    if(angle == null) fail('rotation needs an angle in degrees');
    return `${factor(p)}*rot3AxisAngle(normalize(${fvec(3, axis)}), ${F(angle)})`;
}

export function scalePoint(p, scale){
    return `${factor(p)}/${Array.isArray(scale) ? fvec(3, scale) : lit('float', scale)}`;
}

// Multiply a local distance by the smallest scale for a conservative step.
export function smallestScale(scale, where){
    if(scale?.__knob){
        if(scale.type !== 'float' || !Number.isFinite(scale.min) || scale.min <= 0 ||
           !Number.isFinite(scale.value) || scale.value <= 0){
            fail(`${where}: scale knob '${scale.name}' needs type float and a positive minimum and value`);
        }
        return scale.name;
    }
    const axes = typeof scale === 'number' ? [scale, scale, scale] : scale;
    if(!Array.isArray(axes) || axes.length !== 3 || !axes.every(x => Number.isFinite(x) && x > 0)){
        fail(`${where}: a scale must be greater than 0, given as a number or [sx, sy, sz], not ${JSON.stringify(scale)}`);
    }
    return fnum(Math.min(...axes));
}


//-------------------------------------------------
// laying text out
//-------------------------------------------------

//a comment written in a scene: // in front of every line
export const commentLines = (text) => text.split('\n').map(l => `//${l}`).join('\n');

//remove the indentation a block has in common, and its blank first and last lines
export function dedent(text){
    const lines = text.split('\n');
    while(lines.length && lines[0].trim() === '') lines.shift();
    while(lines.length && lines[lines.length - 1].trim() === '') lines.pop();
    const depths = lines.filter(l => l.trim() !== '').map(l => l.match(/^\s*/)[0].length);
    const cut = depths.length ? Math.min(...depths) : 0;
    return lines.map(l => l.slice(cut)).join('\n');
}

//indent every line that is not blank by n spaces
export const indent = (text, n) => text.split('\n').map(l => (l.trim() === '' ? '' : ' '.repeat(n) + l)).join('\n');
