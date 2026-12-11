//-------------------------------------------------
// WRITING THE SCENE
//
// a scene.js builds a list of entries: object() and sheet(). emit() turns
// the list into the GLSL the tracer needs (glsl/tracer/trace/hit.glsl):
//
//   for each object, in order    its position, its sdf, its bound or its exact
//                                trace, and its material
//   then the lists               sdfAll, sdfOf, isSheet, materialOf
//   then the scene               sdf_Scene (what a ray marches), trace_Scene
//                                (what it intersects exactly), the lights
//
// a shape is only ever asked to write itself (dist, bound, stop: see
// shapes.js), and so is a material (write, scatters, index, emits: see
// materials.js). this file knows nothing of the library, the methods, or the
// material model.
//-------------------------------------------------

import {indent, commentLines, bodyText, vec, isOrigin, localPoint, smallestScale, factor} from './glsl.js';
import {materialOf, ambientMedium} from './materials.js';
import {stopOf} from './shapes.js';
import {collect} from './declare.js';
import {fail, take, nameOK, REQUIRED} from './check.js';


//-------------------------------------------------
// the entries of a scene
//-------------------------------------------------

//one region of space. a shape with several regions (a glass and the liquid
//in it) takes materials: {glass: ..., liquid: ...} in place of material:, and
//its regions are named <object>_<region>
export function object(name, spec){
    nameOK('object', name);
    const o = take(`object '${name}'`, spec, {
        at: [0, 0, 0], rotate: null, scale: null,     //where it sits
        shape: REQUIRED,
        material: null, materials: null,              //one of the two
        bound: null,                                  //a glsl`` expression of q, to use in place of the shape's own
        nestedIn: null,                               //the name of the object this one is inside
        comment: null,
    });
    const where = `object '${name}'`;
    if(o.material !== null) o.material = materialOf(`${where}: material`, o.material);
    if(o.materials !== null){
        if(typeof o.materials !== 'object') fail(`${where}: materials is {region: material, ...}`);
        o.materials = Object.fromEntries(Object.entries(o.materials).map(([r, m]) => [r, materialOf(`${where}: materials.${r}`, m)]));
    }
    return {__node: 'object', name, ...o};
}

//a surface with two faces and no inside
export function sheet(name, spec){
    nameOK('sheet', name);
    const o = take(`sheet '${name}'`, spec, {
        at: [0, 0, 0], rotate: null, scale: null,
        shape: REQUIRED, front: REQUIRED, back: REQUIRED,
        bound: null, comment: null,
    });
    const front = materialOf(`sheet '${name}': front`, o.front), back = materialOf(`sheet '${name}': back`, o.back);
    //a sheet has no inside: what is on either side of it is whatever it sits in
    for(const [face, m] of [['front', front], ['back', back]]){
        if(m.hasInterior) fail(`sheet '${name}': ${face} sets the inside of its material (ior, absorb, mfp, ...), and a sheet has no inside. Give it a material of the surface only, or make this an object().`);
    }
    return {__node: 'sheet', name, ...o, front, back};
}

//the knobs and fields declared while the scene file ran are collected here
export function scene(spec){
    const {knobs, fields} = collect();     //first, so a refused scene leaves none behind
    return {__scene: true, knobs, fields, ...take('scene', spec, {
        objects: REQUIRED,
        lights: [],                           //optional: one entry or a list of entries
        environment: [],                      //optional: one entry or a list (room, floor, backdrop, ...)
        sky: undefined, march: undefined,     //passed on to the harness as they are
        glsl: [],                             //the scene's own helper GLSL
        ambient: null,                        //fog: the medium of the open air
    })};
}


//-------------------------------------------------
// a function being written
//-------------------------------------------------

class Body{
    constructor(owner){ this.owner = owner; this.lines = []; this.count = {}; }

    //add `type name = expr;` and return the name: q, q2, q3 for points, d, d2, d3 for the rest
    let(type, expr){
        const stem = (type === 'vec3') ? 'q' : 'd';
        const n = (this.count[stem] = (this.count[stem] ?? 0) + 1);
        const name = (n === 1) ? stem : stem + n;
        this.lines.push(`    ${type} ${name} = ${expr};`);
        return name;
    }

    text(result){ return [...this.lines, `    return ${result};`].join('\n'); }
}


//-------------------------------------------------
// where an entry sits
//-------------------------------------------------
// an entry has {at, rotate, scale}, all optional (at is the origin when left
// out). from them:
//   P       the text of its position
//   here    a world point p seen from its position only
//   local   p seen from the entry itself: turned and scaled too
//   back    what turns a local distance into a world one, when it is scaled

function placement(node, defs){
    const {at, scale} = node;
    if(!at || !(at.__glsl || (Array.isArray(at) && at.length === 3))) fail(`'${node.name}': at is [x, y, z], not ${JSON.stringify(at)}`);
    if(scale !== null && !((typeof scale === 'number' ? [scale] : scale).every(x => x > 0))){
        fail(`'${node.name}': a scale must be greater than 0, not ${JSON.stringify(scale)}. To reflect a shape use .mirror().`);
    }
    let P = isOrigin(at) ? null : vec(at);
    //a position made of plain numbers gets a name: it is used in several places
    if(P && Array.isArray(at) && at.every(x => typeof x === 'number')){
        defs.push(`const vec3 ${node.name.toUpperCase()}_P = ${P};`);
        P = `${node.name.toUpperCase()}_P`;
    }
    const here = localPoint('p', P);
    if(!node.rotate && !node.scale) return {P: P ?? 'vec3(0.0)', here, local: here, back: null};

    defs.push(`vec3 toLocal_${node.name}(vec3 p){\n    return ${localPoint('p', P, node)};\n}`);
    return {P: P ?? 'vec3(0.0)', here, local: `toLocal_${node.name}(p)`,
            back: node.scale ? smallestScale(node.scale) : null};
}


//-------------------------------------------------
// one entry -> its GLSL, and a few facts about it
//-------------------------------------------------

function writeObject(node, cx){
    const {name} = node, isSheet = node.__node === 'sheet';
    const defs = [], before = [], kept = new Map(), count = {};
    const {P, here, local, back} = placement(node, defs);
    const turned = local !== here;
    const s = node.shape;
    if(!s || !(s.dist || s.regions)) fail(`'${name}': its shape is not a shape — use lib.<name>({...}) or variety(...), with or without methods applied`);
    if(s.endless && !node.bound) fail(`'${name}': a variety goes on forever. Clip it (.clip(shape)), or give the object a bound:`);
    if(s.regions) return writeSeveral(node, s, {here, local, back}, defs);
    if(isSheet ? false : !node.material){
        fail(`'${name}': needs a material:` + (node.materials ? ` (materials: is for a shape with several regions)` : ''));
    }

    //what a shape may ask of the object it is being written for
    const owner = {
        name,
        //do something once for this object, however many of its functions ask
        once:   (key, make) => kept.has(key) ? kept.get(key) : (kept.set(key, make()), kept.get(key)),
        //a name no other function of this object has: data_rock, then data_rock2
        fresh:  (stem) => { const n = (count[stem] = (count[stem] ?? 0) + 1); return `${stem}_${name}${n > 1 ? n : ''}`; },
        //GLSL to put in front of the sdf
        define: (text) => before.push(text),
        //a GLSL function several objects may want, written once: ahead of
        //every object (shared), or in front of the first object that asks
        function: (f) => {
            const prev = cx.functions.get(f.name);
            if(prev && prev.text !== f.text){
                fail(`'${name}': two different GLSL functions are named '${f.name}' (${f.from}). `
                   + `The other is from ${prev.from}, for '${prev.object}'. Rename one.`);
            }
            if(prev) return;
            cx.functions.set(f.name, {...f, object: name});
            if(!f.shared) before.push(f.text);
        },
    };
    const fn = (fnName, write) => {
        const b = new Body(owner);
        const result = write(b, b.let('vec3', local));
        return `float ${fnName}(vec3 p){\n${b.text(back ? `${factor(result)}*${back}` : result)}\n}`;
    };

    const sdf = fn(`sdf_${name}`, s.dist);
    defs.push(...before, (node.comment ? commentLines(node.comment) + '\n' : '') + sdf);

    //traced exactly only if it is a bare library shape with a Trace, unturned,
    //and not a region light bends inside (that one must be marched)
    const traced  = !!s.trace && !turned && !cx.curved.has(name);
    if(traced && node.bound) fail(`'${name}': a bound: is only used when an object is marched, and this one is intersected exactly. Remove the bound:`);
    const marched = isSheet && !traced;
    if(marched) defs.push(fn(`march_${name}`, stopOf(s)));

    //the bound: written in the scene (in the frame of its position), else the
    //shape's own, asked in the object's own frame so it fits when turned or scaled
    let bound = null;
    if(!traced){
        if(node.bound)                 bound = `float bound_${name}(vec3 p){\n    vec3 q = ${here};\n    return ${bodyText(node.bound)};\n}`;
        else if(s.bound)               bound = fn(`bound_${name}`, s.bound);
    }
    if(bound)  defs.push(bound);
    if(traced) defs.push(`float trace_${name}(Ray ray){\n    return ${s.trace(P)};\n}`);

    const region = {
        name, NAME: name.toUpperCase(), local, sheet: isSheet,
        material: node.material, front: node.front, back: node.back,
        nestedIn: node.nestedIn ?? null,
        data: (s.data ?? []).map(d => ({name: d.name, type: d.type, call: d.call('q')})),
    };
    const call = marched ? `march_${name}(p)` : `sdf_${name}(p)`;
    return {
        name, defs, regions: [region],
        uses:   s.uses,
        sdfAll: `    gSDF[ID_${region.NAME}] = ${call};`,
        march:  traced ? null : {bound: !!bound, call},
        trace:  traced ? `trace_${name}(ray)` : null,
        //a traced sphere that emits is a light a diffuse bounce may aim at
        light:  (traced && s.lightRadius && node.material?.emits) ? `c = ${P}; r = ${s.lightRadius};` : null,
    };
}

//an object whose shape gives several regions from one call: one function
//fills them all, and each region also gets a function of its own for its normal
function writeSeveral(node, s, {here, local, back}, defs){
    const {name} = node;
    const names = s.regions.map(r => `${name}_${r}`), list = names.join(', ');
    const given = Object.keys(node.materials ?? {});
    if(node.__node === 'sheet') fail(`'${name}': a sheet cannot have a shape with several regions`);
    if(s.regions.some(r => !given.includes(r)) || given.some(r => !s.regions.includes(r))){
        fail(`'${name}': its shape has the regions ${s.regions.join(', ')}, so it needs materials: {${s.regions.join(', ')}}`
           + (given.length ? `, not {${given.join(', ')}}` : ''));
    }
    if(node.nestedIn) fail(`'${name}': nestedIn is not available for an object with several regions`);

    const b = new Body({name});
    const q = b.let('vec3', local);
    const lines = [...b.lines, `    ${s.fill(b, q, names)}`, ...(back ? names.map(n => `    ${n} *= ${back};`) : [])];
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '')
        + `void sdf_${name}(vec3 p, ${names.map(n => `out float ${n}`).join(', ')}){\n${lines.join('\n')}\n}`);
    defs.push(names.map(n => `float sdf_${n}(vec3 p){ float ${list}; sdf_${name}(p, ${list}); return ${n}; }`).join('\n'));

    let bound = null;
    if(node.bound) bound = `float bound_${name}(vec3 p){\n    vec3 q = ${here};\n    return ${bodyText(node.bound)};\n}`;
    else if(s.bound){
        const bb = new Body({name});
        const result = s.bound(bb, bb.let('vec3', local));
        bound = `float bound_${name}(vec3 p){\n${bb.text(back ? `${factor(result)}*${back}` : result)}\n}`;
    }
    if(bound) defs.push(bound);

    return {
        name, defs, uses: s.uses,
        regions: names.map((n, i) => ({name: n, NAME: n.toUpperCase(), local, sheet: false, data: [],
                                       material: node.materials[s.regions[i]], nestedIn: null})),
        sdfAll:  `    sdf_${name}(p, ${names.map(n => `gSDF[ID_${n.toUpperCase()}]`).join(', ')});`,
        march:   {bound: !!bound, several: names},
        trace: null, light: null,
    };
}


//-------------------------------------------------
// a region's material
//-------------------------------------------------
// each region gets one function: its Surface and the Medium inside it. the
// material writes the body (materials.js); here it is given what it reads.

//a body that names q (the local point) or what the shape says about it (faceData, ...) is given them
function locals(text, r){
    const data = r.data.filter(d => new RegExp(`\\b${d.name}\\b`).test(text));
    return ((/\bq\b/.test(text) || data.length) ? `    vec3 q = ${r.local};\n` : '')
         + data.map(d => `    ${d.type} ${d.name} = ${d.call};\n`).join('');
}

function writeMaterial(r){
    if(r.sheet){
        const f = r.front.write(), k = r.back.write();
        return `Material material_${r.name}(vec3 p, inout vec3 n, bool front){\n`
             + `    if(front){\n${indent(locals(f, r) + f, 4)}\n    }\n${locals(k, r)}${k}\n}`;
    }
    //where light bends, the index is a function of its own, and the material calls it
    const body = r.material.write(r.index ? `indexField_${r.name}(${r.local})` : null);
    return `Material material_${r.name}(vec3 p, inout vec3 n){\n${locals(body, r)}${body}\n}`;
}


//-------------------------------------------------
// the whole scene
//-------------------------------------------------

//what can only be seen with the whole list in hand
function checkScene(regions, objects, knobs, fields){
    //one name, one thing. ids and position constants are written in capitals,
    //so two names differing only by case would collide there
    const seen = new Map();
    for(const name of [...objects.map(o => o.name), ...regions.map(r => r.name)]){
        const before = seen.get(name.toUpperCase());
        if(before !== undefined && before !== name) fail(`'${before}' and '${name}' differ only by case. Give them different names.`);
        seen.set(name.toUpperCase(), name);
    }
    for(const [name, n] of Object.entries(objects.reduce((c, o) => ({...c, [o.name]: (c[o.name] ?? 0) + 1}), {}))){
        if(n > 1) fail(`'${name}' is the name of ${n} objects. Every object needs its own name.`);
    }
    //a knob or a field is a global name in the shader; a region is a local one in some of its functions
    for(const k of [...knobs, ...fields]){
        if(seen.has(k.name.toUpperCase())) fail(`'${k.name}' is both ${k.__knob ? 'a knob' : 'a field'} and an object or region. Rename one.`);
    }

    //objects are listed inner to outer, so a nested object comes before the one it is inside
    regions.forEach((r, i) => {
        if(!r.nestedIn) return;
        const outer = regions.findIndex(x => x.name === r.nestedIn);
        if(outer === -1) fail(`'${r.name}' is nestedIn '${r.nestedIn}', and there is no object of that name`);
        if(outer < i)    fail(`'${r.name}' is nested in '${r.nestedIn}' but comes after it. List the inner object first.`);
    });
}


const banner = (title) => `//--- ${title} ${'-'.repeat(Math.max(3, 66 - title.length))}`;

//`if(id == ID_A){ return ...; }` for each region. with no `otherwise` the
//last region is the plain return
function byId(regions, each, otherwise = null){
    const rows = regions.map(r => `    if(id == ID_${r.NAME}){ return ${each(r)}; }`);
    if(otherwise === null) rows[rows.length - 1] = `    return ${each(regions[regions.length - 1])};`;
    else rows.push(`    return ${otherwise};`);
    return rows.join('\n');
}

//each knob with its saved value (settings.js), or the value it was declared
//with. a saved value that no longer fits is warned about and not refused: a
//scene must still run after a knob is renamed or changes type, but the value
//it loses should not go without a word
function knobValues(knobs, saved = {}){
    const fits = (k, v) => {
        const numbers = (n) => Array.isArray(v) && v.length === n && v.every(x => typeof x === 'number');
        return k.type === 'bool' ? typeof v === 'boolean' : k.type === 'color' ? numbers(3) : k.type === 'vec2' ? numbers(2) : typeof v === 'number';
    };
    for(const name of Object.keys(saved)){
        if(!knobs.some(k => k.name === name)){
            console.warn(`settings.js has a value for '${name}', and the scene has no knob of that name. It is ignored, and the next Save to Scene drops it.`);
        }
    }
    return knobs.map(({__knob, ...k}) => {
        const v = saved[k.name];
        if(v === undefined) return {...k};
        if(!fits(k, v)){
            console.warn(`settings.js has ${JSON.stringify(v)} for the ${k.type} knob '${k.name}': the wrong kind of value, so the knob starts at the value it was declared with.`);
            return {...k};
        }
        return {...k, value: Array.isArray(v) ? [...v] : v};
    });
}

const asEntries = (where, x) => {
    const list = (x == null) ? [] : Array.isArray(x) ? x : [x];
    if(list.some(o => !o || !o.__node)) fail(`scene: ${where} must be object(...) or sheet(...) entries`);
    return list;
};

export function emit(description, settings = {}){
    if(!description || !description.__scene) fail('emit() takes what a scene.js exports: scene({...})');
    const {objects: subjectList, lights: lightEntries, environment: envEntries, knobs, fields, ambient} = description;
    if(!Array.isArray(subjectList) || !subjectList.length || subjectList.some(o => !o || !o.__node)){
        fail('scene: objects is a list of object(...) and sheet(...) entries, with at least one');
    }
    const objects = [...subjectList, ...asEntries('lights', lightEntries), ...asEntries('environment', envEntries)];

    //a region whose index of refraction is an expression of the point bends
    //light inside it (trace/odeMarch.glsl), and its surface must be marched
    const curved = new Set();
    for(const node of objects){
        if(node.material?.index) curved.add(node.name);
        for(const [r, m] of Object.entries(node.materials ?? {})) if(m.index) curved.add(`${node.name}_${r}`);
    }

    const cx = {curved, functions: new Map()};
    const units   = objects.map(node => writeObject(node, cx));
    const regions = units.flatMap(u => u.regions);
    const walk    = regions.some(r => !r.sheet && r.material.scatters);
    checkScene(regions, objects, knobs, fields);

    //the index is one function, read by the ray marcher and by the region's own material
    const media = regions.filter(r => curved.has(r.name));
    for(const r of media) r.index = r.material.index;

    const out = [];

    //the library files the scene names. the ones every shader has already are left out
    const seen = new Set();
    for(const e of units.flatMap(u => u.uses)){
        if(e.vocabulary || seen.has(e.file)) continue;
        seen.add(e.file);
        out.push(`//--- library: ${e.file} ---\n` + e.src.trimEnd());
    }
    for(const block of description.glsl) out.push(bodyText(block));     //the scene's own helper GLSL

    out.push(`//--- the objects, inner to outer\n`
        + regions.map((r, i) => `const int ID_${r.NAME} = ${i};`).join('\n')
        + `\n\nconst int N_OBJ = ${regions.length};\nfloat gSDF[N_OBJ];`);

    if(fields.length) out.push(fields.map(f => f.body).join('\n\n'));
    if(media.length)  out.push(media.map(r => `float indexField_${r.name}(vec3 q){\n    return ${r.index};\n}`).join('\n\n'));
    const shared = [...cx.functions.values()].filter(f => f.shared);
    if(shared.length) out.push(shared.map(f => f.text).join('\n\n'));

    for(const u of units) out.push([banner(u.name), ...u.defs, ...u.regions.map(writeMaterial)].join('\n\n'));

    //--- the lists -----------------------------------------------------------
    const sheets = regions.filter(r => r.sheet).map(r => `id == ID_${r.NAME}`);
    const lists = [
        `void sdfAll(vec3 p){\n${units.map(u => u.sdfAll).join('\n')}\n}`,
        `float sdfOf(int id, vec3 p){\n${byId(regions, r => `sdf_${r.name}(p)`)}\n}`,
        `bool isSheet(int id){ return ${sheets.length ? sheets.join(' || ') : 'false'}; }`,
        `Material materialOf(int id, vec3 p, inout vec3 n, bool front){\n`
            + `${byId(regions, r => `material_${r.name}(p, n${r.sheet ? ', front' : ''})`)}\n}`,
    ];
    if(walk){
        //inside a region: inside its surface, and outside everything nested in it
        const inside = (r) => r.sheet ? 'false' : [`sdf_${r.name}(p) < 0.0`,
            ...regions.filter(x => x.nestedIn === r.name).map(x => `sdf_${x.name}(p) >= 0.0`)].join(' && ');
        lists.push(`bool insideOf(int id, vec3 p){\n${byId(regions, inside, 'false')}\n}`);
    }
    if(media.length){
        lists.push(`bool isMedium(int id){ return ${media.map(r => `id == ID_${r.NAME}`).join(' || ')}; }`);
        lists.push(`float indexFieldOf(int id, vec3 p){\n${byId(media, r => `indexField_${r.name}(${r.local})`, '1.0')}\n}`);
    }
    if(ambient) lists.push(ambientMedium(ambient));
    out.push([banner('the lists'), ...lists].join('\n\n'));

    //--- what a ray marches, and what it intersects exactly --------------------
    const steps = units.filter(u => u.march).map(u => {
        const b = `b_${u.name}`;
        if(u.march.several){
            //one call gives every region of the object
            const g = u.march.several, list = g.join(', ');
            const all = `float ${list};\n        sdf_${u.name}(p, ${list});\n        d = min(d, ${g.reduce((a, x) => `min(${a}, ${x})`)});`;
            return u.march.bound
                ? `    float ${b} = bound_${u.name}(p);\n    if(${b} > BOUND_MARGIN){ d = min(d, ${b}); }\n    else{\n        ${all}\n    }`
                : `    {\n        ${all}\n    }`;
        }
        //a region nested inside this one would be hidden by it, so march the shell between them
        const call = regions.filter(x => x.nestedIn === u.name)
            .reduce((acc, x) => `max(${acc}, -sdf_${x.name}(p))`, u.march.call);
        return u.march.bound
            ? `    float ${b} = bound_${u.name}(p);\n    d = min(d, (${b} > BOUND_MARGIN) ? ${b} : ${call});`
            : `    d = min(d, ${call});`;
    });
    const traces = units.filter(u => u.trace).map(u => `    d = min(d, ${u.trace});`);
    const lights = units.filter(u => u.light).map(u => u.light);
    out.push([banner('the scene'),
        steps.length  ? `float sdf_Scene(vec3 p){\n    float d = maxDist;\n${steps.join('\n')}\n    return d;\n}`
                      : `float sdf_Scene(vec3 p){\n    return maxDist;  //nothing here is marched\n}`,
        traces.length ? `float trace_Scene(Ray ray){\n    float d = maxDist;\n${traces.join('\n')}\n    return d;\n}`
                      : `float trace_Scene(Ray ray){\n    return maxDist;  //nothing here is intersected exactly\n}`,
        `int numLights(){ return ${lights.length}; }`,
        `void lightSphere(int i, out vec3 c, out float r){\n`
            + (lights.length ? lights.map((l, i) => (i < lights.length - 1) ? `    if(i == ${i}){ ${l} return; }` : `    ${l}`).join('\n')
                             : '    c = vec3(0.); r = 0.;') + `\n}`,
    ].join('\n\n'));

    //--- what the harness needs beside the GLSL --------------------------------
    //`authored` is settings.js as the file gave it: Save to Scene writes that
    //back, never the switches and the sky added here
    const defines = [...(settings.defines ?? []),
        ...(walk ? ['SCENE_SUBSURFACE'] : []),
        ...(media.length ? ['SCENE_HAS_MEDIA'] : []),
        ...(ambient ? ['SCENE_AMBIENT_MEDIUM'] : [])];
    const result = {...settings, params: knobValues(knobs, settings.values), authored: settings};
    if(defines.length) result.defines = [...new Set(defines)];
    if(description.sky   !== undefined) result.sky   = description.sky;
    if(description.march !== undefined) result.march = description.march;

    //default orbit pivot: average position of the scene's subjects
    const subjects = subjectList.filter(o => Array.isArray(o.at) && o.at.every(x => typeof x === 'number'));
    if(subjects.length && settings.target === undefined){
        result.target = [0, 1, 2].map(i => subjects.reduce((s, o) => s + o.at[i], 0) / subjects.length);
    }

    return {scene: out.join('\n\n\n') + '\n', settings: result};
}
