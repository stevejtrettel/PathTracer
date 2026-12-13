//-------------------------------------------------
// EQUATIONS -> DUAL-NUMBER GLSL
//
// a formula is a plain float GLSL function with no loops or branches:
//
//     float kummer(float x, float y, float z, float w, float muSqr){
//         float x2 = x*x;
//         ...
//         return <expression>;
//     }
//
// this writes the same function over dual numbers: every value that depends
// on x, y, z or w becomes a vec4 (value, d/dx, d/dy, d/dz), so one call gives
// the value and the gradient. the arithmetic is in glsl/library/shapes/dualNumbers.glsl.
//
// an equation may also be given as one expression, 'x^3 + y^3 - a*x*y*z'.
//
// allowed in a formula: `float a = ...;`, `a = ...;`, `return ...;`, the
// operators + - * /, brackets, a whole-number power with ^ (in an expression
// string), and sqrt sin cos tan exp sinh cosh. a formula that needs more (a loop, a
// branch) is written by hand over dual numbers: variety(glsl`...`).
//
// used by variety.js. tested by render-tests/equations/check.mjs, which
// runs every translated formula against its original.
//-------------------------------------------------

const FUNCTIONS = {sqrt: 'dSqrt', sin: 'dSin', cos: 'dCos', tan: 'dTan', exp: 'dExp', sinh: 'dSinh', cosh: 'dCosh'};


//---- reading ----------------------------------------------------------------

function tokens(src){
    src = src.trim();
    const out = [], re = /\s*(?:(\d+\.?\d*(?:[eE][-+]?\d+)?|\.\d+(?:[eE][-+]?\d+)?)|([A-Za-z_]\w*)|(.))/gy;
    for(let m; (m = re.exec(src)) && m[0] !== ''; ){
        if(m[1] !== undefined) out.push({num: m[1]});
        else if(m[2] !== undefined) out.push({id: m[2]});
        else if(m[3] !== undefined) out.push({op: m[3]});
    }
    return out;
}

//an expression, as a tree: {num} | {id} | {neg, a} | {op, a, b} | {pow, a, n} | {call, a}
function expression(src){
    const t = tokens(src), i = {at: 0};
    const e = read(t, i, 0);
    const extra = t[i.at];
    if(extra) throw new Error(`unexpected '${extra.op ?? extra.id ?? extra.num}' after expression`);
    return e;
}

function read(t, i, tight){
    const next = () => t[i.at], take = () => t[i.at++];
    const is   = (op) => next() && next().op === op;
    function group(){
        take();
        const e = read(t, i, 0);
        if(!is(')')) throw new Error("expected ')'");
        take();
        return e;
    }
    function atom(){
        if(is('(')) return group();
        const k = take();
        if(!k) throw new Error('the expression ends too soon');
        if(k.num !== undefined) return {num: k.num};
        if(k.op === '-') return {neg: true, a: read(t, i, 25)};
        if(k.id !== undefined){
            if(!is('(')) return {id: k.id};
            if(!Object.hasOwn(FUNCTIONS, k.id)) throw new Error(`'${k.id}(...)' is not one of ${Object.keys(FUNCTIONS).join(', ')}`);
            return {call: k.id, a: group()};
        }
        throw new Error(`unexpected '${k.op}'`);
    }
    let left = atom();
    for(;;){
        const k = next(), op = k && k.op;
        const power = {'+': 10, '-': 10, '*': 20, '/': 20, '^': 30}[op];
        if(!power || power <= tight) return left;
        take();
        if(op === '^'){
            const n = take();
            if(!n || n.num === undefined || !/^\d+$/.test(n.num)) throw new Error('a power must be a whole number');
            if(is('^')) throw new Error('parenthesize successive powers');
            if(!Number.isSafeInteger(Number(n.num))) throw new Error('power too large');
            left = {pow: true, a: left, n: parseInt(n.num, 10)};
        }
        else left = {op, a: left, b: read(t, i, power)};
    }
}

//every `float name(...){ ... }` in a source, by name
export function parseFunctions(src){
    const code = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
    const found = new Map();
    const pattern = /\s*float\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{([^}]*)\}/y;
    const source = code.trim();
    while(pattern.lastIndex < source.length){
        const m = pattern.exec(source);
        if(!m) throw new Error('expected a float formula with a complete function body');
        const [, name, params, body] = m;
        const names = params.split(',').map(param => {
            const arg = param.trim().match(/^float\s+([A-Za-z_]\w*)$/);
            if(!arg) throw new Error(`${name}: every parameter must be a named float`);
            return arg[1];
        });
        if(new Set(names).size !== names.length) throw new Error(`${name}: duplicate parameter`);
        if(names.slice(0, 3).join(',') !== 'x,y,z') throw new Error(`${name}: a formula starts (float x, float y, float z[, float w], ...)`);
        const coords = names.slice(0, names[3] === 'w' ? 4 : 3);
        if(!body.trimEnd().endsWith(';')) throw new Error(`${name}: expected ';'`);
        const lines = body.split(';').map(s => s.trim()).filter(Boolean).map(line => {
            const r = line.match(/^return\b\s*([\s\S]*)$/);
            if(r) return {ret: true, e: expression(r[1])};
            const a = line.match(/^(float\s+)?([A-Za-z_]\w*)\s*=\s*([\s\S]*)$/);
            if(!a) throw new Error(`${name}: cannot read '${line}' (only 'float a = ...;', 'a = ...;' and 'return ...;')`);
            return {declares: !!a[1], name: a[2], e: expression(a[3])};
        });
        if(!lines.at(-1)?.ret || lines.slice(0, -1).some(s => s.ret))
            throw new Error(`${name}: expected one return at the end`);
        if(found.has(name)) throw new Error(`duplicate formula '${name}'`);
        found.set(name, {name, formula: true, arity: coords.length, coords,
                         trailing: names.slice(coords.length).map(n => ({name: n, type: 'float'})), lines});
    }
    if(!found.size) throw new Error('no formula found: expected float name(float x, float y, float z, ...){ ... }');
    return found;
}

//one expression: the names that are not x y z w are its parameters
export function parseEquation(src){
    const e = expression(src);
    const ids = new Set();
    (function walk(n){ if(n.id) ids.add(n.id); for(const k of ['a', 'b']) if(n[k]) walk(n[k]); })(e);
    const coords = ids.has('w') ? ['x', 'y', 'z', 'w'] : ['x', 'y', 'z'];
    return {arity: coords.length, coords, params: [...ids].filter(n => !coords.includes(n)), lines: [{ret: true, e}]};
}

export function checkParams(eq, given = {}){
    const need = eq.params;
    for(const n of need) if(given[n] === undefined) throw new Error(`the equation needs a value for '${n}'`);
    for(const n of Object.keys(given)) if(!need.includes(n)) throw new Error(`the equation has no parameter '${n}'`);
}


//---- writing ----------------------------------------------------------------

const float  = (s) => /[.eE]/.test(s) ? s : s + '.0';
const lifted = (s) => `vec4(${s}, 0.0, 0.0, 0.0)`;
const wrap   = (x, power) => x.power < power ? `(${x.text})` : x.text;

//an expression as GLSL: {text, dual, power}. `dual` says whether it depends on the point
function write(n, kinds, save, lift){
    if(n.num !== undefined) return {text: float(n.num), dual: false, power: 99};
    if(n.id  !== undefined){
        if(!(n.id in kinds)) throw new Error(`'${n.id}' is not a coordinate, a parameter, or a name defined above`);
        return {text: kinds[n.id].text ?? n.id, dual: kinds[n.id].dual, power: 99};
    }
    if(n.neg){ const a = write(n.a, kinds, save, lift); return {text: `-${wrap(a, 26)}`, dual: a.dual, power: 25}; }
    if(n.call){
        const a = write(n.a, kinds, save, lift);
        return {text: `${a.dual ? FUNCTIONS[n.call] : n.call}(${a.text})`, dual: a.dual, power: 99};
    }
    if(n.pow){
        const a = write(n.a, kinds, save, lift);
        if(n.n === 0) return {text: '1.0', dual: false, power: 99};
        if(n.n === 1) return a;
        //Repeated squaring. Save a compound base if it will be used again.
        const repeats = !a.dual || !Number.isInteger(Math.log2(n.n));
        const base = repeats && !n.a.id && !n.a.num ? save(a.text, a.dual) : a.text;
        function raise(k){
            if(k === 1) return base;
            if(k % 2){
                const rest = raise(k - 1);
                return a.dual ? `dMul(${base}, ${rest})` : `(${base}*${rest})`;
            }
            const half = raise(k / 2);
            if(a.dual) return `dSqr(${half})`;
            const t = k === 2 ? half : save(half, false);
            return `(${t}*${t})`;
        }
        return {text: raise(n.n), dual: a.dual, power: 99};
    }
    const a = write(n.a, kinds, save, lift), b = write(n.b, kinds, save, lift), dual = a.dual || b.dual;
    const same = a.dual === b.dual;
    switch(n.op){
        case '+': case '-': {
            const A = same || a.dual ? a : {...a, text: lift(a.text), power: 99};
            const B = same || b.dual ? b : {...b, text: lift(b.text), power: 99};
            return {text: `${wrap(A, 10)} ${n.op} ${wrap(B, 11)}`, dual, power: 10};
        }
        case '*':
            if(a.dual && b.dual && a.text === b.text) return {text: `dSqr(${a.text})`, dual, power: 99};
            if(a.dual && b.dual) return {text: `dMul(${a.text}, ${b.text})`, dual, power: 99};
            return {text: `${wrap(a, 20)}*${wrap(b, 21)}`, dual, power: 20};      //a float times anything
        case '/':
            if(a.dual && b.dual) return {text: `dDiv(${a.text}, ${b.text})`, dual, power: 99};
            if(b.dual)           return {text: `${wrap(a, 20)}*dInv(${b.text})`, dual, power: 20};
            return {text: `${wrap(a, 20)}/${wrap(b, 21)}`, dual, power: 20};
    }
}

//Read each assignment using the previous bindings. GLSL fixes a variable's
//type at declaration, so a change of type needs a fresh local name.
function bodyLines(f, refs, result = 'return ', second = false){
    const dualType = second ? 'mat4' : 'vec4';
    const lift = second ? x => `jet(${x})` : lifted;
    const kinds = Object.create(null);
    for(const c of f.coords) kinds[c] = {dual: true};
    for(const [name, text] of Object.entries(refs)) kinds[name] = {dual: false, text: text.startsWith('-') ? `(${text})` : text};
    const used = new Set([...Object.keys(kinds), ...Object.values(refs), ...f.lines.map(s => s.name)]);
    let serial = 0;
    const lines = [];
    function fresh(){
        let name;
        do { name = `local${++serial}`; } while(used.has(name));
        return name;
    }
    function save(text, dual){
        const name = fresh();
        lines.push(`    ${dual ? dualType : 'float'} ${name} = ${text};`);
        return name;
    }
    for(const s of f.lines){
        const e = write(s.e, kinds, save, lift);
        if(s.ret){
            lines.push(`    ${result}${e.dual ? e.text : lift(e.text)};`);
            break;
        }
        const old = kinds[s.name];
        if(s.declares && old) throw new Error(`${f.name}: duplicate declaration of '${s.name}'`);
        if(!s.declares && !old) throw new Error(`${f.name}: '${s.name}' has not been declared`);
        const name = old && old.dual !== e.dual ? fresh() : old?.text ?? s.name;
        const type = e.dual ? dualType+' ' : 'float ';
        kinds[s.name] = {dual: e.dual, text: name};
        lines.push(`    ${old?.dual === e.dual ? '' : type}${name} = ${e.text};`);
    }
    return lines;
}

//the three coordinates as duals, and the fourth for a projective formula:
//w = 1 (the affine patch), or the point lifted to the 3-sphere (stereo)
function seeds(arity, view, second = false){
    const type = second ? 'mat4' : 'vec4';
    const d = (c, k) => {
        const axis = [0, 1, 2].map(j => j === k ? '1.0' : '0.0').join(', ');
        return second ? `jet(p.${c}, vec3(${axis}), mat3(0.0))` : `vec4(p.${c}, ${axis})`;
    };
    if(arity === 4 && view !== 'affine'){
        return [`    ${type} x, y, z, w;`,
                `    invStereo(${d('x', 0)},\n              ${d('y', 1)},\n              ${d('z', 2)}, x, y, z, w);`];
    }
    return [...['x', 'y', 'z'].map((c, k) => `    ${type} ${c} = ${d(c, k)};`),
            ...(arity === 4 ? [`    ${type} w = ${second ? "jet(1.0)" : lifted("1.0")};  //the affine patch: w = 1`] : [])];
}

//a formula from a source of functions: its dual twin, and a function `name`, which
//seeds the coordinates, calls it, and returns vec4(gradient, value)
export function emitFunctions({name, src, formula, refs = {}, view = null}){
    const all = parseFunctions(src);
    const f   = formula ? all.get(formula) : [...all.values()][0];
    const params = Object.fromEntries(f.trailing.map(t => [t.name, t.name]));
    const twin = `vec4 ${f.name}(${[...f.coords.map(c => `vec4 ${c}`), ...f.trailing.map(t => `float ${t.name}`)].join(', ')}){\n`
               + bodyLines(f, params).join('\n') + `\n}`;
    const call = `${f.name}(${[...f.coords, ...f.trailing.map(t => refs[t.name])].join(', ')})`;
    const wrapper = `vec4 ${name}(vec3 p){\n${seeds(f.arity, view).join('\n')}\n    vec4 v = ${call};\n    return v.yzwx;\n}`;
    return {wrapper, twin};
}

//one expression: written straight into the function `name`
export function emitEquation({name, src, refs = {}, view = null}){
    const eq = parseEquation(src);
    const v = bodyLines(eq, refs, 'vec4 v = ').join('\n');
    return `vec4 ${name}(vec3 p){\n${seeds(eq.arity, view).join('\n')}\n${v}\n    return v.yzwx;\n}`;
}

// Reuse the expression writer with the mat4 overloads in curvature.glsl.
// Keep the first-order path for the much more frequent distance queries.
export function emitJet({name, eq, refs, view}){
    const seed = seeds(eq.arity, view, true);
    if(eq.trailing){
        const params = eq.trailing.map(t => t.name);
        const args = [...eq.coords.map(c => 'mat4 ' + c), ...params.map(p => 'float ' + p)];
        const call = [...eq.coords, ...params.map(p => refs[p])];
        const kinds = Object.fromEntries(params.map(p => [p,p]));
        return [`mat4 ${name}Formula(${args.join(', ')}){`,
                ...bodyLines(eq, kinds, 'return ', true), '}',
                `mat4 ${name}(vec3 p){`, ...seed, `    return ${name}Formula(${call.join(', ')});`, '}'].join('\n');
    }
    return [`mat4 ${name}(vec3 p){`, ...seed,
            ...bodyLines(eq, refs, 'return ', true), '}'].join('\n');
}
