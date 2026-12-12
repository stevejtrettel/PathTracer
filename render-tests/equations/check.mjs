// The equation check: for every formula, translate it (js/scenegen/equations.js),
// then RUN the translated GLSL text, with GLSL's own rules for vec4 arithmetic,
// and compare with the original float formula:
//
//   the value        at 200 random points
//   the gradient     against the original differentiated numerically
//   homogeneity      a formula in x, y, z, w is projective, so F(t*p) must be
//                    t^d * F(p) for one whole number d
//
// It covers every file in glsl/shapes/varieties/ and the formula sources kept
// beside scenes. A parameter with no //@default is given a random value.
//
//   node render-tests/equations/check.mjs        (or: npm run gen -- --equations)
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {parseFunctions, emitFunctions, emitEquation} from '../../js/scenegen/equations.js';

const root  = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir   = path.join(root, 'glsl/shapes/varieties');
const files = [...readdirSync(dir).filter(f => f.endsWith('.glsl')).map(f => path.join(dir, f)),
               path.join(root, 'scenes/variety-tangle/src/tangle.glsl')];


//---- a small interpreter for the translated GLSL, with GLSL's semantics ------
const isV = Array.isArray;
const bin = (f) => (a, b) => isV(a) ? a.map((x, i) => f(x, isV(b) ? b[i] : b)) : isV(b) ? b.map(y => f(a, y)) : f(a, b);
const add = bin((x, y) => x + y), sub = bin((x, y) => x - y), mul = bin((x, y) => x*y), div = bin((x, y) => x/y);
const dMul2 = (a, b) => [a[0]*b[0], a[0]*b[1] + b[0]*a[1], a[0]*b[2] + b[0]*a[2], a[0]*b[3] + b[0]*a[3]];
const chain = (v, dv, a) => [v, dv*a[1], dv*a[2], dv*a[3]];
const FN = {
    vec4: (a, b, c, d) => [a, b, c, d],
    dMul: (...v) => v.reduce(dMul2),
    dSqr: (a) => dMul2(a, a),
    dInv: (a) => chain(1/a[0], -1/(a[0]*a[0]), a),
    dDiv: (a, b) => dMul2(a, chain(1/b[0], -1/(b[0]*b[0]), b)),
    dSqrt: (a) => chain(Math.sqrt(a[0]), 0.5/Math.sqrt(a[0]), a),
    dSin: (a) => chain(Math.sin(a[0]), Math.cos(a[0]), a),
    dCos: (a) => chain(Math.cos(a[0]), -Math.sin(a[0]), a),
    dTan: (a) => chain(Math.tan(a[0]), 1/Math.cos(a[0])**2, a),
    dExp: (a) => chain(Math.exp(a[0]), Math.exp(a[0]), a),
    sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp,
};
function run(expr, env){
    const t = expr.match(/\d+\.?\d*(?:[eE][-+]?\d+)?|\.\d+|[A-Za-z_]\w*|\S/g);
    let i = 0;
    const atom = () => {
        const k = t[i++];
        if(/^[\d.]/.test(k)) return parseFloat(k);
        if(k === '('){ const v = sum(); i++; return v; }
        if(k === '-') return mul(-1, atom());
        if(t[i] === '('){
            i++;
            const args = [];
            if(t[i] !== ')'){ do{ args.push(sum()); }while(t[i++] === ','); } else i++;
            if(!FN[k]) throw new Error('unknown function ' + k);
            return FN[k](...args);
        }
        if(!(k in env)) throw new Error('unknown name ' + k);
        if(t[i] === '.'){
            i++;
            const components = [...t[i++]].map(c => env[k]['xyzw'.indexOf(c)]);
            return components.length === 1 ? components[0] : components;
        }
        return env[k];
    };
    const prod = () => { let v = atom(); while(t[i] === '*' || t[i] === '/'){ const o = t[i++]; v = (o === '*' ? mul : div)(v, atom()); } return v; };
    const sum  = () => { let v = prod(); while(t[i] === '+' || t[i] === '-'){ const o = t[i++]; v = (o === '+' ? add : sub)(v, prod()); } return v; };
    const v = sum();
    if(i < t.length) throw new Error('leftover: ' + t.slice(i).join(' '));
    return v;
}
function runTwin(text, env){
    env = {...env};
    for(const line of text.slice(text.indexOf('{') + 1, text.lastIndexOf('}')).split(';').map(s => s.trim()).filter(Boolean)){
        const r = line.match(/^return\s+([\s\S]*)$/);
        if(r) return run(r[1], env);
        const a = line.match(/^(?:(vec4|float)\s+)?(\w+)\s*=\s*([\s\S]*)$/);
        const v = run(a[3], env);
        if(a[1] && (a[1] === 'vec4') !== isV(v)) throw new Error(`'${a[2]}' is declared ${a[1]} but holds a ${isV(v) ? 'vec4' : 'float'}`);
        env[a[2]] = v;
    }
}

//---- the original float formula, run as JavaScript -----------------------------
function original(src, name){
    const code = src.replace(/\/\/[^\n]*/g, '');
    const m = code.match(new RegExp(`float\\s+${name}\\s*\\(([^)]*)\\)\\s*\\{([^}]*)\\}`));
    const params = m[1].split(',').map(s => s.trim().split(/\s+/)[1]);
    const body = m[2].replace(/\bfloat\s+/g, 'let ').replace(/\b(sqrt|sin|cos|tan|exp)\(/g, 'Math.$1(');
    return new Function(...params, body);
}


// Cases that the surface library doesn't exercise.
const translate = body => emitFunctions({
    name: 'data', src: `float test(float x, float y, float z){ ${body} }`,
}).twin;
const sample = {x: [2, 1, 0, 0], y: [3, 0, 1, 0], z: [4, 0, 0, 1]};
const reassigned = translate(`
    float a = 0.0;
    float b = sqrt(a);
    a = x;
    a = a*y;
    float local1 = a;
    a = 0.0;
    return local1 + sqrt(a) + b;
`);
// Dual functions return the value followed by its three partial derivatives.
assert.deepEqual(runTwin(reassigned, sample), [6, 3, 2, 0]);
assert.deepEqual(runTwin(translate('return (x+y)*(x+y);'), sample), [25, 10, 10, 0]);
assert.deepEqual(runTwin(translate('return -(-x);'), sample), [2, 1, 0, 0]);
assert.deepEqual(runTwin(translate('return x*(3.0/2.0);'), sample), [3, 1.5, 0, 0]);

// A shape's data function packs the gradient first and the value last.
const equation = (src, refs) => emitEquation({name: 'data', src, refs});
const atPoint = src => runTwin(equation(src), {p: [2, 3, 4]});
assert.deepEqual(atPoint(' 2*(x+y)^1 '), [2, 2, 0, 10]);
assert.deepEqual(atPoint('-x^2 + y + z'), [-4, 1, 1, 3]);
assert.deepEqual(atPoint('x^0'), [0, 0, 0, 1]);

// Limit repeated work in powers.
const sine = atPoint('sin(x)^5');
assert.ok(Math.abs(sine[3] - Math.sin(2)**5) < 1e-12);
assert.ok(Math.abs(sine[0] - 5*Math.sin(2)**4*Math.cos(2)) < 1e-12);
assert.ok([...equation('sin(x)^5').matchAll(/dSin/g)].length <= 1);
const power = equation('a^1024', {a: 'radius'});
const result = runTwin(power, {p: [2, 3, 4], radius: 1.001});
assert.ok(Math.abs(result[3] - 1.001**1024) < 1e-12);
assert.ok([...power.matchAll(/\*/g)].length <= 10);
for(const src of ['(x+y', 'sin(x', 'x y', 'x) + z', 'x > y', 'x^2^3', 'x^', 'x+']){
    assert.throws(() => equation(src), Error, src);
}
assert.throws(() => parseFunctions('float f(float x,float y,float z){return x;} junk'), /expected/);
assert.throws(() => translate('return helper(x);'), /helper/);
assert.throws(() => translate('return x y;'), /unexpected/);
assert.throws(() => translate('a = x; return a;'), /not been declared/);
assert.throws(() => translate('float a = x;'), /return/);
assert.throws(() => translate('return x; return y;'), /return/);

let state = 12345;
const rand = () => (state = (state*1664525 + 1013904223) >>> 0) / 2**32;
let formulas = 0, points = 0, worst = 0;
const failed = [];

for(const file of files){
    const src = readFileSync(file, 'utf8');
    const defaults = {};
    for(const m of src.matchAll(/\/\/@default\s+(\w+)\.(\w+)\s+(-?[\d.eE+]+)/g)) (defaults[m[1]] ??= {})[m[2]] = parseFloat(m[3]);
    let defs;
    try{ defs = parseFunctions(src); }
    catch(e){ failed.push(`${path.basename(file)}: ${e.message}`); continue; }

    for(const f of defs.values()){
        formulas++;
        try{
            const twin = emitFunctions({name: 't', src, formula: f.name, refs: {}}).twin;
            const F    = original(src, f.name);
            const par  = f.trailing.map(t => defaults[f.name]?.[t.name] ?? 0.5 + rand());
            let bad = 0;
            for(let k = 0; k < 200; k++){
                const c = f.coords.map(() => 3*rand() - 1.5);
                const env = Object.fromEntries(f.trailing.map((t, j) => [t.name, par[j]]));
                //x, y, z carry their own derivative; a fourth coordinate is a constant here
                f.coords.forEach((n, j) => env[n] = [c[j], j === 0 ? 1 : 0, j === 1 ? 1 : 0, j === 2 ? 1 : 0]);
                const got = runTwin(twin, env);
                const val = F(...c, ...par);
                if(!Number.isFinite(val) || !got.every(Number.isFinite)) continue;
                const h = 1e-6;
                const grad = [0, 1, 2].map(j => { const a = [...c], b = [...c]; a[j] += h; b[j] -= h; return (F(...a, ...par) - F(...b, ...par))/(2*h); });
                const size = 1 + Math.abs(val) + Math.hypot(...grad);
                const err  = Math.max(Math.abs(got[0] - val), ...grad.map((g, j) => Math.abs(got[j + 1] - g)))/size;
                points++; worst = Math.max(worst, err);
                if(err > 1e-5) bad++;
            }
            if(bad) failed.push(`${f.name}: value or gradient disagrees at ${bad} of 200 points`);

            //a formula in four coordinates must be homogeneous
            if(f.arity === 4){
                let degree = null, off = 0;
                for(let k = 0; k < 40; k++){
                    const c = f.coords.map(() => 2*rand() - 1), t = 1.3 + rand();
                    const a = F(...c, ...par), b = F(...c.map(x => t*x), ...par);
                    if(!(Math.abs(a) > 1e-6)) continue;
                    const d = Math.log(Math.abs(b/a))/Math.log(t);
                    degree ??= Math.round(d);
                    if(Math.abs(d - degree) > 1e-4 || Math.sign(b) !== Math.sign(a)) off++;
                }
                if(off) failed.push(`${f.name}: not homogeneous (it has x, y, z and w, so it must be)`);
            }
        }
        catch(e){ failed.push(`${f.name}: ${e.message}`); }
    }
}

console.log(`${formulas} formulas, ${points} points checked, worst relative error ${worst.toExponential(2)}`);
console.log(failed.length ? 'FAILED:\n  ' + failed.join('\n  ') : 'all agree');
if(failed.length) process.exitCode = 1;
