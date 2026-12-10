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
// the value and the gradient. the arithmetic is in glsl/tracer/math/dualNumbers.glsl.
//
// an equation may also be given as one expression, 'x^3 + y^3 - a*x*y*z'.
//
// allowed in a formula: `float a = ...;`, `a = ...;`, `return ...;`, the
// operators + - * /, brackets, a whole-number power with ^ (in an expression
// string), and sqrt sin cos tan exp. a formula that needs more (a loop, a
// branch) is written by hand over dual numbers: variety({data: glsl`...`}).
//
// used by varieties.js. tested by render-tests/equations/check.mjs, which
// runs every translated formula against its original.
//-------------------------------------------------

const FUNCTIONS = ['sqrt', 'sin', 'cos', 'tan', 'exp'];


//---- reading ----------------------------------------------------------------

function tokens(src){
    const out = [], re = /\s*(?:(\d+\.?\d*(?:[eE][-+]?\d+)?|\.\d+(?:[eE][-+]?\d+)?)|([A-Za-z_]\w*)|(.))/gy;
    for(let m; (m = re.exec(src)) && m[0] !== ''; ){
        if(m[1] !== undefined) out.push({num: m[1]});
        else if(m[2] !== undefined) out.push({id: m[2]});
        else if(m[3] !== undefined) out.push({op: m[3]});
    }
    return out;
}

//an expression, as a tree: {num} | {id} | {neg, a} | {op, a, b} | {pow, a, n} | {call, a}
function expression(t, i = {at: 0}, tight = 0){
    const next = () => t[i.at], take = () => t[i.at++];
    const is   = (op) => next() && next().op === op;
    function atom(){
        const k = take();
        if(!k) throw new Error('the expression ends too soon');
        if(k.num !== undefined) return {num: k.num};
        if(k.op === '('){ const e = expression(t, i, 0); take(); return e; }
        if(k.op === '-') return {neg: true, a: expression(t, i, 25)};
        if(k.id !== undefined){
            if(!is('(')) return {id: k.id};
            if(!FUNCTIONS.includes(k.id)) throw new Error(`'${k.id}(...)' is not one of ${FUNCTIONS.join(', ')}`);
            take(); const a = expression(t, i, 0); take();
            return {call: k.id, a};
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
            left = {pow: true, a: left, n: parseInt(n.num, 10)};
        }
        else left = {op, a: left, b: expression(t, i, power)};
    }
}

//every `float name(...){ ... }` in a source, by name
export function parseFunctions(src){
    const code = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
    const found = new Map();
    for(const m of code.matchAll(/float\s+(\w+)\s*\(([^)]*)\)\s*\{([^}]*)\}/g)){
        const [, name, params, body] = m;
        const args = params.split(',').map(s => s.trim().split(/\s+/));
        if(args.some(a => a[0] !== 'float')) throw new Error(`${name}: every parameter must be a float`);
        const names  = args.map(a => a[1]);
        const coords = ['x', 'y', 'z', 'w'].filter((c, k) => names[k] === c);
        if(coords.length < 3) throw new Error(`${name}: a formula starts (float x, float y, float z[, float w], ...)`);
        const lines = body.split(';').map(s => s.trim()).filter(Boolean).map(line => {
            const r = line.match(/^return\s+([\s\S]*)$/);
            if(r) return {ret: true, e: expression(tokens(r[1]))};
            const a = line.match(/^(float\s+)?(\w+)\s*=\s*([\s\S]*)$/);
            if(!a) throw new Error(`${name}: cannot read '${line}' (only 'float a = ...;', 'a = ...;' and 'return ...;')`);
            return {declares: !!a[1], name: a[2], e: expression(tokens(a[3]))};
        });
        found.set(name, {name, formula: true, arity: coords.length, coords,
                         trailing: names.slice(coords.length).map(n => ({name: n, type: 'float'})), lines});
    }
    if(!found.size) throw new Error('no formula found: expected float name(float x, float y, float z, ...){ ... }');
    return found;
}

//one expression: the names that are not x y z w are its parameters
export function parseEquation(src){
    const e = expression(tokens(src));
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
function write(n, kinds){
    if(n.num !== undefined) return {text: float(n.num), dual: false, power: 99};
    if(n.id  !== undefined){
        if(!(n.id in kinds)) throw new Error(`'${n.id}' is not a coordinate, a parameter, or a name defined above`);
        return {text: kinds[n.id].text ?? n.id, dual: kinds[n.id].dual, power: 99};
    }
    if(n.neg){ const a = write(n.a, kinds); return {text: `-${wrap(a, 25)}`, dual: a.dual, power: 25}; }
    if(n.call){
        const a = write(n.a, kinds);
        return {text: `${a.dual ? 't' : ''}${n.call}(${a.text})`, dual: a.dual, power: 99};
    }
    if(n.pow){
        const a = write(n.a, kinds);
        if(n.n === 0) return {text: '1.0', dual: false, power: 99};
        //repeated squaring: a^5 = a * (a^2)^2
        const raise = (k) => k === 1 ? a.text
            : (k % 2) ? (a.dual ? `tmul(${a.text}, ${raise(k - 1)})` : `(${wrap(a, 21)}*${raise(k - 1)})`)
                      : (a.dual ? `tsqr(${raise(k / 2)})` : (r => `(${r}*${r})`)(k === 2 ? wrap(a, 21) : raise(k / 2)));
        return {text: raise(n.n), dual: a.dual, power: 99};
    }
    const a = write(n.a, kinds), b = write(n.b, kinds), dual = a.dual || b.dual;
    const same = a.dual === b.dual;
    switch(n.op){
        case '+': case '-': {
            const A = same || a.dual ? a : {...a, text: lifted(a.text), power: 99};
            const B = same || b.dual ? b : {...b, text: lifted(b.text), power: 99};
            return {text: `${wrap(A, 10)} ${n.op} ${wrap(B, n.op === '-' ? 11 : 10)}`, dual, power: 10};
        }
        case '*':
            if(a.dual && b.dual) return {text: `tmul(${a.text}, ${b.text})`, dual, power: 99};
            return {text: `${wrap(a, 20)}*${wrap(b, 20)}`, dual, power: 20};      //a float times anything
        case '/':
            if(a.dual && b.dual) return {text: `tdiv(${a.text}, ${b.text})`, dual, power: 99};
            if(b.dual)           return {text: `${wrap(a, 20)}*tinv(${b.text})`, dual, power: 20};
            return {text: `${wrap(a, 20)}/${wrap(b, 21)}`, dual, power: 20};
    }
}

//which names hold duals: the coordinates, and anything ever assigned one
function kindsOf(f, refs){
    const kinds = {};
    for(const c of f.coords) kinds[c] = {dual: true};
    for(const [name, text] of Object.entries(refs)) kinds[name] = {dual: false, text};
    for(let changed = true; changed; ){
        changed = false;
        for(const s of f.lines){
            if(s.ret) continue;
            const was = kinds[s.name];
            let dual;
            try{ dual = write(s.e, kinds).dual; }catch(e){ if(was) continue; throw e; }
            if(!was){ kinds[s.name] = {dual}; changed = true; }
            else if(dual && !was.dual){ was.dual = true; changed = true; }
        }
    }
    return kinds;
}

function bodyLines(f, kinds){
    return f.lines.map(s => {
        const e = write(s.e, kinds);
        const text = (kind) => (kind && !e.dual) ? lifted(e.text) : e.text;
        if(s.ret) return `    return ${text(true)};`;
        const dual = kinds[s.name].dual;
        return `    ${s.declares ? (dual ? 'vec4 ' : 'float ') : ''}${s.name} = ${text(dual)};`;
    });
}

//the three coordinates as duals, and the fourth for a projective formula:
//w = 1 (the affine patch), or the point lifted to the 3-sphere (stereo)
function seeds(arity, view){
    const d = (c, k) => `vec4(p.${c}, ${[0, 1, 2].map(j => j === k ? '1.0' : '0.0').join(', ')})`;
    if(arity === 4 && view !== 'affine'){
        return [`    vec4 x, y, z, w;`,
                `    invStereo(${d('x', 0)},\n              ${d('y', 1)},\n              ${d('z', 2)}, x, y, z, w);`];
    }
    return [...['x', 'y', 'z'].map((c, k) => `    vec4 ${c} = ${d(c, k)};`),
            ...(arity === 4 ? [`    vec4 w = vec4(1.0, 0.0, 0.0, 0.0);      //the affine patch: w = 1`] : [])];
}

//a formula from a source of functions: its dual twin, and data_<name>, which
//seeds the coordinates, calls it, and returns vec4(gradient, value)
export function emitFunctions({name, src, formula, refs = {}, view = null}){
    const all = parseFunctions(src);
    const f   = formula ? all.get(formula) : [...all.values()][0];
    const kinds = kindsOf(f, Object.fromEntries(f.trailing.map(t => [t.name, t.name])));
    const twin = `vec4 ${f.name}(${[...f.coords.map(c => `vec4 ${c}`), ...f.trailing.map(t => `float ${t.name}`)].join(', ')}){\n`
               + bodyLines(f, kinds).join('\n') + `\n}`;
    const call = `${f.name}(${[...f.coords, ...f.trailing.map(t => refs[t.name])].join(', ')})`;
    const wrapper = `vec4 data_${name}(vec3 p){\n${seeds(f.arity, view).join('\n')}\n    vec4 v = ${call};\n    return v.yzwx;\n}`;
    return {wrapper, pieces: [{key: `dual ${f.name}`, text: twin}]};
}

//one expression: written straight into data_<name>
export function emitEquation({name, src, refs = {}, view = null}){
    const eq = parseEquation(src);
    const kinds = kindsOf(eq, refs);
    const v = bodyLines(eq, kinds)[0].replace('return ', 'vec4 v = ');
    return `vec4 data_${name}(vec3 p){\n${seeds(eq.arity, view).join('\n')}\n${v}\n    return v.yzwx;\n}`;
}
