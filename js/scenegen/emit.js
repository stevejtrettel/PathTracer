//-------------------------------------------------
// WRITING THE SCENE
//
// a scene.js builds a list of entries: solid() and surface(). emit() turns
// the list into the GLSL the tracer needs (glsl/tracer/trace/hit.glsl):
//
//   for each object, in order    its position, its sdf, its bound or its exact
//                                trace, and its material
//   then the lists               sdfAll, sdfOf, isSheet, materialOf
//   then the scene               sdf_Scene (what a ray marches), trace_Scene
//                                (what it intersects exactly), the lights
//
// Shapes write their distance and bound. materials.js supplies the GLSL
// for each material and tells us which kinds of transport it needs.
//-------------------------------------------------

import {indent, commentLines, bodyText, vec, isOrigin, rotatePoint, scalePoint, smallestScale, factor} from './glsl.js';
import {materialOf, materialBody, ambientMedium} from './materials.js';
import {Shape} from './shapes.js';
import {collect} from './declare.js';
import {fail, take, nameOK, REQUIRED} from './check.js';


//-------------------------------------------------
// the entries of a scene
//-------------------------------------------------

//one region of space. a shape with several regions (a glass and the liquid
//in it) takes materials: {glass: ..., liquid: ...} in place of material:, and
//its regions are named <object>_<region>
export function solid(name, spec){
    nameOK('solid', name);
    const o = take(`solid '${name}'`, spec, {
        at: [0, 0, 0], rotate: null, scale: null,     //where it sits
        shape: REQUIRED, clip: null,
        material: null, materials: null,              //one of the two
        bound: null,                                  //a glsl`` expression of q, to use in place of the shape's own
        nestedIn: null,                               //the name of the object this one is inside
        comment: null,
    });
    const where = `solid '${name}'`;
    if(o.material !== null && o.materials !== null){
        fail(`${where}: give either material for one region or materials for several regions. Remove the other key.`);
    }
    if(o.nestedIn !== null && (typeof o.nestedIn !== 'string' || !o.nestedIn)){
        fail(`${where}: nestedIn needs the name of the enclosing solid, such as 'shell'.`);
    }
    if(o.nestedIn === name) fail(`${where}: a solid cannot be nested inside itself. Remove nestedIn or name another solid.`);
    if(o.material !== null) o.material = materialOf(`${where}: material`, o.material);
    if(o.materials !== null){
        if(typeof o.materials !== 'object' || Array.isArray(o.materials)) fail(`${where}: materials is {region: material, ...}`);
        o.materials = Object.fromEntries(Object.entries(o.materials).map(([r, m]) => [r, materialOf(`${where}: materials.${r}`, m)]));
    }
    return {__node: 'solid', name, ...o};
}

//a surface with two faces and no inside
export function surface(name, spec){
    nameOK('surface', name);
    const o = take(`surface '${name}'`, spec, {
        at: [0, 0, 0], rotate: null, scale: null,
        shape: REQUIRED, clip: null, front: REQUIRED, back: REQUIRED,
        bound: null, comment: null,
    });
    const front = materialOf(`surface '${name}': front`, o.front), back = materialOf(`surface '${name}': back`, o.back);
    //a surface has no inside: what is on either side of it is whatever it sits in
    for(const [face, m] of [['front', front], ['back', back]]){
        if(m.hasMedium) fail(`surface '${name}': ${face} sets the inside of its material (ior, absorb, meanFreePath, ...), and a surface has no inside. Give it a material with no interior, or make this a solid().`);
    }
    return {__node: 'surface', name, ...o, front, back};
}

export function scene(spec){
    const description = take('scene', spec, {
        objects: REQUIRED,
        lights: [],                           //optional: one entry or a list of entries
        environment: [],                      //optional: one entry or a list (room, floor, backdrop, ...)
        sky: undefined, march: undefined,     //passed on to the harness as they are
        glsl: [],                             //the scene's own helper GLSL
        ambient: null,                        //fog: the medium of the open air
    });
    if(!Array.isArray(description.glsl)) fail('scene: glsl needs a list of helper functions. Wrap the GLSL in [ ].');
    return {__scene: true, ...description, ...collect(description)};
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
    const {at, rotate, scale} = node;
    const where = `'${node.name}'`;
    let P = vec(at, where);
    if(isOrigin(at)) P = null;
    //a position made of plain numbers gets a name: it is used in several places
    if(P && Array.isArray(at) && at.every(x => typeof x === 'number')){
        defs.push(`const vec3 ${node.name.toUpperCase()}_P = ${P};`);
        P = `${node.name.toUpperCase()}_P`;
    }
    const here = P ? `p - ${P}` : 'p';
    P ??= 'vec3(0.0)';
    if(!rotate && scale === null) return {P, here, local: here, back: null};

    const back = scale === null ? null : smallestScale(scale, where);
    let q = here;
    if(rotate) q = rotatePoint(q, rotate.axis, rotate.angle);
    if(back) q = scalePoint(q, scale);
    defs.push(`vec3 toLocal_${node.name}(vec3 p){\n    return ${q};\n}`);
    return {P, here, local: `toLocal_${node.name}(p)`, back};
}


//-------------------------------------------------
// one entry -> its GLSL, and a few facts about it
//-------------------------------------------------

//A shape measures distance in its own coordinates. Convert it back to
//world units before returning it, for the sdf, the march and the bound.
function distanceFunction(name, write, owner, local, back){
    const body = new Body(owner);
    const q = body.let('vec3', local);
    let result = write(body, q);
    if(back) result = `${factor(result)}*${back}`;
    return `float ${name}(vec3 p){\n${body.text(result)}\n}`;
}

function writeBound(node, shape, owner, here, local, back){
    //An explicit bound uses the object's position alone. The shape's own
    //bound turns and scales with it.
    const name = `bound_${node.name}`;
    if(node.bound) return `float ${name}(vec3 p){\n    vec3 q = ${here};\n    return ${bodyText(node.bound)};\n}`;
    if(shape.bound) return distanceFunction(name, shape.bound, owner, local, back);
    return null;
}

// Shapes can share helpers across objects and reuse definitions within one.
function shapeOwner(name, defs, functions){
    const kept = new Map(), count = {};
    return {
        name,
        //do something once for this object, however many of its functions ask
        once(key, make){
            if(!kept.has(key)) kept.set(key, make());
            return kept.get(key);
        },
        //a name no other function of this object has: data_rock, then data_rock2
        fresh(stem){
            count[stem] = (count[stem] ?? 0) + 1;
            const suffix = count[stem] === 1 ? '' : count[stem];
            return `${stem}_${name}${suffix}`;
        },
        //GLSL to put in front of the sdf
        define: (text) => defs.push(text),
        //a GLSL function several objects may want, written once: ahead of
        //every object (shared), or in front of the first object that asks
        function: (f) => {
            const prev = functions.get(f.name);
            if(prev && prev.text !== f.text){
                fail(`'${name}': two different GLSL functions are named '${f.name}' (${f.from}). `
                   + `The other is from ${prev.from}, for '${prev.object}'. Rename one.`);
            }
            if(prev) return;
            functions.set(f.name, {...f, object: name});
            if(!f.shared) defs.push(f.text);
        },
    };
}

// Each object writes its own contributions to sdfAll, sdf_Scene and
// trace_Scene. The scene only has to collect them in order.
function writeObject(node, functions){
    const {name} = node, isSurface = node.__node === 'surface';
    const defs = [];
    const {P, here, local, back} = placement(node, defs);
    const turned = local !== here;
    const {shape, clip} = node;
    if(!(shape instanceof Shape)) fail(`'${name}': its shape is not a shape — use lib.<name>({...}) or variety(...), with or without methods applied`);
    if(clip !== null && (!(clip instanceof Shape) || clip.regions)){
        fail(`'${name}': clip needs a shape with one region`);
    }
    // The intersection supplies the bound and dependencies for either kind of object.
    const s = clip && !shape.regions ? shape.intersect(clip) : shape;
    if(!isSurface && !s.regions && !node.material){
        fail(`'${name}': needs a material:` + (node.materials ? ` (materials: is for a shape with several regions)` : ''));
    }

    const owner = shapeOwner(name, defs, functions);
    if(s.regions) return writeSeveral(node, s, {here, local, back}, defs, owner);

    // A solid gains a cut face. A surface keeps its original normal right to the rim.
    const sdf = distanceFunction(`sdf_${name}`, isSurface ? shape.dist : s.dist, owner, local, back);
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '') + sdf);

    //traced exactly only if it is a bare library shape with a Trace, unturned,
    //and not a region light bends inside (that one must be marched)
    const traced  = !!s.trace && !turned && !node.material?.index;
    if(traced && node.bound) fail(`'${name}': a bound: is only used when an object is marched, and this one is intersected exactly. Remove the bound:`);
    const signed = `sdf_${name}(p)`;
    let distance = `abs(${signed})`;
    if(isSurface && clip){
        // Stop on either face, only inside the clip. No cap across the cut.
        function clippedSheet(b, p){
            const d = b.let('float', shape.dist(b, p));
            return `max(abs(${d}), ${clip.dist(b, p)})`;
        }
        defs.push(distanceFunction(`march_${name}`, clippedSheet, owner, local, back));
        distance = `march_${name}(p)`;
    }

    const bound = !traced && writeBound(node, s, owner, here, local, back);
    if(bound) defs.push(bound);
    if(traced) defs.push(`float trace_${name}(Ray ray){\n    return ${s.trace(P)};\n}`);

    const region = {
        name, NAME: name.toUpperCase(), local, surface: isSurface,
        material: node.material, front: node.front, back: node.back,
        nestedIn: node.nestedIn ?? null,
        data: (s.data ?? []).map(d => ({name: d.name, type: d.type, call: d.call('q')})),
    };
    // Only solids can have a negative entry in the region lookup.
    const regionDistance = isSurface ? distance : signed;
    const aimAtLight = traced && s.lightRadius && node.material?.emits;
    return {
        name, defs, regions: [region], uses: s.uses, bounded: !!bound,
        lookup: `    gSDF[ID_${region.NAME}] = ${regionDistance};`,
        march: traced ? null : marchStep(name, bound, distance),
        trace: traced ? `    d = min(d, trace_${name}(ray));` : null,
        light: aimAtLight ? `c = ${P}; r = ${s.lightRadius};` : null,
    };
}

// Far from a bounded object we can step without evaluating its shape.
function marchStep(name, bound, distance){
    if(!bound) return `    d = min(d, ${distance});`;
    return `    float b_${name} = bound_${name}(p);
    d = min(d, (b_${name} > BOUND_MARGIN) ? b_${name} : ${distance});`;
}

//an object whose shape gives several regions from one call: one function
//fills them all, and each region also gets a function of its own for its normal
function writeSeveral(node, s, {here, local, back}, defs, owner){
    const {name} = node;
    const names = s.regions.map(r => `${name}_${r}`), list = names.join(', ');
    const given = Object.keys(node.materials ?? {});
    if(node.__node === 'surface') fail(`'${name}': a surface cannot have a shape with several regions`);
    if(s.regions.some(r => !given.includes(r)) || given.some(r => !s.regions.includes(r))){
        fail(`'${name}': its shape has the regions ${s.regions.join(', ')}, so it needs materials: {${s.regions.join(', ')}}`
           + (given.length ? `, not {${given.join(', ')}}` : ''));
    }
    if(node.nestedIn) fail(`'${name}': nestedIn is not available for an object with several regions`);

    const b = new Body(owner);
    const q = b.let('vec3', local);
    const {clip} = node;
    const cut = clip && b.let('float', clip.dist(b, q));
    const lines = [...b.lines, `    ${s.fill(b, q, names)}`];
    if(cut) for(const n of names) lines.push(`    ${n} = max(${n}, ${cut});`);
    if(back) for(const n of names) lines.push(`    ${n} *= ${back};`);
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '')
        + `void sdf_${name}(vec3 p, ${names.map(n => `out float ${n}`).join(', ')}){\n${lines.join('\n')}\n}`);
    for(const n of names){
        defs.push(`float sdf_${n}(vec3 p){
    float ${list};
    sdf_${name}(p, ${list});
    return ${n};
}`);
    }

    const bound = writeBound(node, s, owner, here, local, back);
    if(bound) defs.push(bound);

    const regions = names.map((n, i) => ({
        name: n, NAME: n.toUpperCase(), local, surface: false, data: [],
        material: node.materials[s.regions[i]], nestedIn: null,
    }));
    const slots = regions.map(r => `gSDF[ID_${r.NAME}]`);
    return {
        name, defs, regions, uses: clip ? [...s.uses, ...clip.uses] : s.uses, bounded: !!bound,
        lookup: `    sdf_${name}(p, ${slots.join(', ')});`,
        march: marchSeveral(name, bound, names),
        trace: null,
        light: null,
    };
}


// One call computes all the distances. Step to the nearest boundary.
function marchSeveral(name, bound, names){
    const list = names.join(', ');
    const nearest = names.map(n => `abs(${n})`).reduce((a, b) => `min(${a}, ${b})`);
    const block = `{
        float ${list};
        sdf_${name}(p, ${list});
        d = min(d, ${nearest});
    }`;
    if(!bound) return `    ${block}`;
    return `    float b_${name} = bound_${name}(p);
    if(b_${name} > BOUND_MARGIN){ d = min(d, b_${name}); }
    else${block}`;
}


//-------------------------------------------------
// a region's material
//-------------------------------------------------
// each region gets one function: its Surface and the Medium inside it. the
// body comes from materials.js. Here we supply its local variables.

//a body that names q (the local point) or what the shape says about it (faceData, ...) is given them
function locals(text, r){
    const data = r.data.filter(d => new RegExp(`\\b${d.name}\\b`).test(text));
    return ((/\bq\b/.test(text) || data.length) ? `    vec3 q = ${r.local};\n` : '')
         + data.map(d => `    ${d.type} ${d.name} = ${d.call};\n`).join('');
}

function writeMaterial(r){
    if(r.surface){
        const front = materialBody(r.front), back = materialBody(r.back);
        const branch = front === back ? '' :
            `    if(front){\n${indent(locals(front, r) + front, 4)}\n    }\n`;
        return `Material material_${r.name}(vec3 p, inout vec3 n, bool front){\n`
             + `${branch}${locals(back, r)}${back}\n}`;
    }
    //where light bends, the index is a function of its own, and the material calls it
    const body = materialBody(r.material, r.material.index ? `indexField_${r.name}(${r.local})` : null);
    return `Material material_${r.name}(vec3 p, inout vec3 n){\n${locals(body, r)}${body}\n}`;
}


//-------------------------------------------------
// the whole scene
//-------------------------------------------------

//what can only be seen with the whole list in hand
function checkScene(objects, regions, knobs, fields){
    // Each object owns its name and any region names it generates.
    // IDs and position constants use uppercase names.
    const seen = new Map();
    function claim(name, owner){
        const key = name.toUpperCase();
        const prev = seen.get(key);
        if(prev && prev.name !== name) fail(`'${prev.name}' and '${name}' differ only by case. Give them different names.`);
        if(prev && prev.owner === owner) fail(`'${name}' is the name of 2 objects. Every object needs its own name.`);
        if(prev) fail(`'${name}' is used by both '${prev.owner}' and '${owner}'. Rename one object to avoid a region name collision.`);
        seen.set(key, {name, owner});
    }
    for(const object of objects){
        if(object.name === 'Scene') fail("'Scene' generates sdf_Scene, which the tracer uses for the whole scene. Rename the object.");
        claim(object.name, object.name);
        for(const r of object.regions){
            if(r.name !== object.name) claim(r.name, object.name);
            if(r.NAME === 'NONE') fail(`'${r.name}' generates ID_NONE, which the tracer uses for empty space. Rename the object.`);
        }
    }
    // Knobs and fields share the shader's global namespace.
    const globals = new Set(['ID_NONE', 'N_OBJ', 'gSDF', 'sdfAll', 'sdfOf', 'isSheet', 'materialOf',
                             'sdf_Scene', 'trace_Scene', 'numLights', 'lightSphere']);
    for(const r of regions){
        globals.add(`ID_${r.NAME}`);
        globals.add(`material_${r.name}`);
        globals.add(`sdf_${r.name}`);
    }
    for(const object of objects){
        globals.add(`sdf_${object.name}`);
        if(object.trace) globals.add(`trace_${object.name}`);
        if(object.bounded) globals.add(`bound_${object.name}`);
    }
    for(const k of [...knobs, ...fields]){
        if(globals.has(k.name)) fail(`'${k.name}' is already defined by the tracer or generated scene. Rename the ${k.__knob ? 'knob' : 'field'}.`);
        if(seen.has(k.name.toUpperCase())) fail(`'${k.name}' is both ${k.__knob ? 'a knob' : 'a field'} and an object or region. Rename one.`);
    }

    //objects are listed inner to outer, so a nested object comes before the one it is inside
    regions.forEach((r, i) => {
        if(!r.nestedIn) return;
        const outer = regions.findIndex(x => x.name === r.nestedIn);
        if(outer === -1) fail(`'${r.name}' is nestedIn '${r.nestedIn}', and there is no object of that name`);
        if(regions[outer].surface) fail(`'${r.name}' is nestedIn '${r.nestedIn}', but a surface has no interior. Name a solid instead.`);
        if(outer < i)    fail(`'${r.name}' is nested in '${r.nestedIn}' but comes after it. List the inner object first.`);
    });
}


const banner = (title) => `//--- ${title} ${'-'.repeat(Math.max(3, 66 - title.length))}`;

//`if(id == ID_A) return ...;` for each region. with no `otherwise` the
//last region is the plain return
function byId(regions, each, otherwise = null){
    const rows = regions.map((r, i) => {
        const last = otherwise === null && i === regions.length - 1;
        return last ? `    return ${each(r)};` : `    if(id == ID_${r.NAME}) return ${each(r)};`;
    });
    if(otherwise !== null) rows.push(`    return ${otherwise};`);
    return rows.join('\n');
}

function writeLists(objects, regions, walk, media, ambient){
    const surfaces = regions.filter(r => r.surface).map(r => `id == ID_${r.NAME}`);
    const lists = [
        `void sdfAll(vec3 p){\n${objects.map(object => object.lookup).join('\n')}\n}`,
        `float sdfOf(int id, vec3 p){\n${byId(regions, r => `sdf_${r.name}(p)`)}\n}`,
        `bool isSheet(int id){ return ${surfaces.length ? surfaces.join(' || ') : 'false'}; }`,
        `Material materialOf(int id, vec3 p, inout vec3 n, bool front){\n`
            + `${byId(regions, r => `material_${r.name}(p, n${r.surface ? ', front' : ''})`)}\n}`,
    ];
    if(walk){
        //inside a region: inside its surface, and outside everything nested in it
        function inside(r){
            if(r.surface) return 'false';
            const tests = [`sdf_${r.name}(p) < 0.0`];
            for(const child of regions){
                if(child.nestedIn === r.name) tests.push(`sdf_${child.name}(p) >= 0.0`);
            }
            return tests.join(' && ');
        }
        lists.push(`bool insideOf(int id, vec3 p){\n${byId(regions, inside, 'false')}\n}`);
    }
    if(media.length){
        lists.push(`bool isMedium(int id){ return ${media.map(r => `id == ID_${r.NAME}`).join(' || ')}; }`);
        lists.push(`float indexFieldOf(int id, vec3 p){\n${byId(media, r => `indexField_${r.name}(${r.local})`, '1.0')}\n}`);
    }
    if(ambient) lists.push(ambientMedium(ambient));
    return [banner('Object lookup'), ...lists].join('\n\n');
}

function nearestHit(signature, steps, empty){
    if(!steps.length) return `float ${signature}{\n    return maxDist;  //${empty}\n}`;
    return `float ${signature}{
    float d = maxDist;
${steps.join('\n')}
    return d;
}`;
}

function writeScene(objects){
    const steps = [], traces = [], lights = [];
    for(const {march, trace, light} of objects){
        if(march) steps.push(march);
        if(trace) traces.push(trace);
        if(light) lights.push(light);
    }

    const choices = [];
    for(let i = 0; i < lights.length - 1; i++){
        choices.push(`    if(i == ${i}){ ${lights[i]} return; }`);
    }
    choices.push(lights.length ? `    ${lights.at(-1)}` : '    c = vec3(0.);\n    r = 0.;');

    return [
        banner('Scene intersections'),
        nearestHit('sdf_Scene(vec3 p)', steps, 'nothing here is marched'),
        nearestHit('trace_Scene(Ray ray)', traces, 'nothing here is intersected exactly'),
        banner('Light aiming'),
        `int numLights(){ return ${lights.length}; }`,
        `void lightSphere(int i, out vec3 c, out float r){\n${choices.join('\n')}\n}`,
    ].join('\n\n');
}

const asEntries = (where, x) => {
    const list = (x == null) ? [] : Array.isArray(x) ? x : [x];
    if(list.some(o => !o || !o.__node)) fail(`scene: ${where} must be solid(...) or surface(...) entries`);
    return list;
};

export function emit(description){
    if(!description || !description.__scene) fail('emit() takes what a scene.js exports: scene({...})');
    const {objects: subjectList, lights: lightEntries, environment: envEntries, knobs, fields, ambient} = description;
    if(!Array.isArray(subjectList) || !subjectList.length || subjectList.some(o => !o || !o.__node)){
        fail('scene: objects is a list of solid(...) and surface(...) entries, with at least one');
    }
    const entries = [...subjectList, ...asEntries('lights', lightEntries), ...asEntries('environment', envEntries)];

    const functions = new Map();
    const objects = entries.map(entry => writeObject(entry, functions));
    const regions = objects.flatMap(object => object.regions);
    const walk    = regions.some(r => !r.surface && r.material.scatters);
    checkScene(objects, regions, knobs, fields);

    const media = regions.filter(r => r.material?.index);
    const out = [];

    //the library files the scene names. the ones every shader has already are left out
    const seen = new Set();
    for(const e of objects.flatMap(object => object.uses)){
        if(e.vocabulary || seen.has(e.file)) continue;
        seen.add(e.file);
        out.push(`//--- library: ${e.file} ---\n` + e.src.trimEnd());
    }
    for(const block of description.glsl) out.push(bodyText(block));     //the scene's own helper GLSL

    out.push(banner('Objects, inner to outer') + `\n\n`
        + regions.map((r, i) => `const int ID_${r.NAME} = ${i};`).join('\n')
        + `\n\nconst int N_OBJ = ${regions.length};\nfloat gSDF[N_OBJ];`);

    if(fields.length) out.push(fields.map(f => f.body).join('\n\n'));
    if(media.length)  out.push(media.map(r => `float indexField_${r.name}(vec3 q){\n    return ${r.material.index};\n}`).join('\n\n'));
    const shared = [...functions.values()].filter(f => f.shared);
    if(shared.length) out.push(shared.map(f => f.text).join('\n\n'));

    for(const object of objects){
        out.push([banner(object.name), ...object.defs, ...object.regions.map(writeMaterial)].join('\n\n'));
    }

    out.push(writeLists(objects, regions, walk, media, ambient));
    out.push(writeScene(objects));

    //The tracer only compiles the kinds of transport this scene needs.
    const defines = [];
    if(walk) defines.push('SCENE_SUBSURFACE');
    if(media.length) defines.push('SCENE_HAS_MEDIA');
    if(ambient) defines.push('SCENE_AMBIENT_MEDIUM');

    //Orbit around the average of the subjects with known positions.
    const subjects = subjectList.filter(o => Array.isArray(o.at) && o.at.every(x => typeof x === 'number'));
    const target = [0, 0, 0];
    for(const subject of subjects){
        for(let i = 0; i < 3; i++) target[i] += subject.at[i];
    }
    if(subjects.length){
        for(let i = 0; i < 3; i++) target[i] /= subjects.length;
    }

    const glsl = out.join('\n\n') + '\n';
    return {glsl, knobs, defines, target, sky: description.sky, march: description.march};
}
