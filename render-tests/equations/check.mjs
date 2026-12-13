// The equation check: for every formula, translate it (js/scenegen/equations.js),
// then RUN the translated GLSL text, with GLSL's own rules for vec4 arithmetic,
// and compare with the original float formula:
//
//   the value        at 200 random points
//   the gradient     against the original differentiated numerically
//   homogeneity      a formula in x, y, z, w is projective, so F(t*p) must be
//                    t^d * F(p) for one whole number d
//
// It covers every file in glsl/library/shapes/varieties/ and the formula sources kept
// beside scenes. A parameter with no //@default is given a random value.
//
//   node render-tests/equations/check.mjs        (or: npm run gen -- --equations)
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {parseFunctions, emitFunctions, emitEquation} from '../../js/scenegen/equations.js';

const root  = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir   = path.join(root, 'glsl/library/shapes/varieties');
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
    dSinh: a => chain(Math.sinh(a[0]), Math.cosh(a[0]), a),
    dCosh: a => chain(Math.cosh(a[0]), Math.sinh(a[0]), a),
    sinh: Math.sinh, cosh: Math.cosh,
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
    const body = m[2].replace(/\bfloat\s+/g, 'let ').replace(/\b(sqrt|sin|cos|tan|exp|sinh|cosh)\(/g, 'Math.$1(');
    return new Function(...params, body);
}


// A correct translation can still be the wrong surface. At regular points
// of a minimal surface the unit normal has zero divergence (twice H).
function checkMinimal(name, twin){
    const data = ([x,y,z]) => runTwin(twin, {
        x: [x,1,0,0], y: [y,0,1,0], z: [z,0,0,1],
    });
    for(const t of [-0.72, 0.31, 0.84]){
        const points = {
            catenoid: [Math.cosh(t), 0, t],
            helicoid: [Math.cos(t), Math.sin(t), t],
            scherkFirst: [t, 0.2, Math.log(Math.cos(t)/Math.cos(0.2))],
            scherkSecond: [t, 0.3, Math.asin(Math.sinh(t)*Math.sinh(0.3))],
        };
        const p = points[name];
        if(!p) return;
        const normal = (axis, step) => {
            const q = [...p];
            q[axis] += step;
            const g = data(q).slice(1);
            return g[axis]/Math.hypot(...g);
        };
        const h = 1e-5;
        const div = p.reduce((d, _, i) => d + (normal(i,h) - normal(i,-h))/(2*h), 0);
        if(!(Math.abs(data(p)[0]) < 1e-10 && Math.abs(div) < 1e-7)){
            throw new Error(`expected a regular minimal surface at ${p}`);
        }
    }
}

// Compare with the two radial factors of the torus and with direct
// unit inversion. These checks exercise the equations independently of AD.
function checkCyclide(name, F){
    const R = 1.25, r = 0.375;
    function torus(x,y,z){
        const rho = Math.hypot(x,y);
        return ((rho-R)**2 + z*z - r*r)*((rho+R)**2 + z*z - r*r);
    }
    function near(value, expected){
        if(!(Math.abs(value-expected) < 1e-10*(1+Math.abs(expected)))){
            throw new Error(`expected ${expected}, got ${value}`);
        }
    }
    for(const [x,y,z] of [[0.18,-0.32,0.45], [-1.4,0.61,0.17], [R,0,r]]){
        if(name === 'dupinCyclide') near(F(x,y,z,R,0,r), torus(x,y,z));
        if(name === 'invertedTorus'){
            const s = x*x + y*y + z*z;
            for(const t of [0, R-r, R, R+r, 2]){
                near(F(x,y,z,R,r,t), s*s*torus(x/s+t,y/s,z/s));
            }
        }
    }
    if(name === 'dupinCyclide'){
        // In the xy plane the two circles have centres ±c and radii R ∓ mu.
        const c = 0.4;
        for(const mu of [0.2, c, 0.7, R, 1.6]){
            for(const sign of [-1,1]){
                const radius = R-sign*mu;
                near(F(sign*c+0.6*radius,0.8*radius,0,R,c,mu), 0);
            }
        }
    }
}

// Build actual SL(2) representations. Check the trace conventions
// independently of the polynomial and its automatic differentiation.
function checkCharacter(name, F){
    const tr = m => m[0] + m[3];
    const inv = ([a,b,c,d]) => [d,-b,-c,a];
    const mul = ([a,b,c,d], [e,f,g,h]) => [a*e+b*g, a*f+b*h, c*e+d*g, c*f+d*h];
    const near = (value, target) => {
        if(!(Math.abs(value-target) < 1e-9)) throw new Error(`expected ${target}, got ${value}`);
    };
    const matrices = [[1,2,0,1], [0,-1,1,3], [2,1,1,1], [0.5,0,0,2]];
    for(const A of matrices) for(const B of matrices){
        const AB = mul(A,B);
        const x = tr(A), y = tr(B), z = tr(AB);
        if(name === 'markoff'){
            const level = tr(mul(mul(AB,inv(A)),inv(B))) + 2;
            near(F(x,y,z), level);
            near(F(y*z-x,y,z), level);
            near(F(x,x*z-y,z), level);
            near(F(x,y,x*y-z), level);
        }
        if(name === 'goldman') for(const C of matrices){
            const D = inv(mul(AB,C));
            near(F(z,tr(mul(B,C)),tr(mul(C,A)),x,y,tr(C),tr(D)), 0);
        }
    }
}

// Generate critical values directly from repeated roots or a singular Jacobian.
function checkDiscriminant(name, F){
    const on = (x,y,z) => {
        if(!(Math.abs(F(x,y,z)) < 1e-10)) throw new Error(`missed critical value (${x}, ${y}, ${z})`);
    };
    if(!(Math.abs(F(0.5,0.4,0.2)) > 1e-6)) throw new Error('unexpected zero');
    for(const z of [-0.6, 0, 0.35, 0.7]){
        for(const t of [-0.7, -0.25, 0, 0.4, 0.65]){
            if(name === 'cuspidalEdge') on(t*t, t**3, z);
            if(name === 'swallowtail'){
                on(4*t*(z-t*t), 3*t**4 - 2*z*t*t, z);
                on(8*t**3, -3*t**4, 3*t*t); // triple root
                on(0, z*z, z); // two double roots, possibly complex
            }
        }
        if(name === 'ellipticUmbilic') for(let i=0; i<24; i++){
            const a = Math.PI*i/12, u = z*Math.cos(a), v = z*Math.sin(a);
            on(u*u-v*v+2*z*u, -2*u*v+2*z*v, z);
        }
        if(name === 'hyperbolicUmbilic'){
            on(z,0,0);
            on(0,z,0);
            for(const r of [-1.7,-1,-0.5,0.5,1,1.7]){
                const u = z*r, v = z/r;
                on(u*u+2*z*v, v*v+2*z*u, z);
            }
        }
    }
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
            if(path.basename(file) === 'discriminants.glsl') checkDiscriminant(f.name, F);
            if(path.basename(file) === 'character.glsl') checkCharacter(f.name, F);
            if(path.basename(file) === 'cyclides.glsl') checkCyclide(f.name, F);
            if(path.basename(file) === 'minimal.glsl') checkMinimal(f.name, twin);
            if(path.basename(file) === 'periodic.glsl'){
                const p = [0.31, -1.26, 2.43];
                for(let i = 0; i < 3; i++){
                    const q = [...p];
                    q[i] += 2*Math.PI;
                    if(!(Math.abs(F(...p) - F(...q)) < 1e-10)) throw new Error('expected period 2 pi on each axis');
                }
            }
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
