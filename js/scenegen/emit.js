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

import {bareCode} from './readGLSL.js';
import {indent, commentLines, bodyText, vec, isOrigin, rotatePoint, scalePoint, smallestScale, factor} from './glsl.js';
import {materialBody, ambientMedium} from './materials.js';
import {fail} from './check.js';


//-------------------------------------------------
// a function being written
//-------------------------------------------------

class Body{
    constructor(dataFor){ this.dataFor = dataFor; this.lines = []; this.count = {}; }

    //add `type name = expr;` and return the name: q, q2, q3 for points, d, d2, d3 for the rest
    let(type, expr){
        const stem = (type === 'vec3' || type === 'vec2') ? 'q' : 'd';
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
// A relative point is measured from the object's center in world axes.
// A local point also undoes the object's rotation and scale.
function placement(node, defs){
    const {name, at, rotate, scale} = node;
    const where = `'${name}'`;
    let center = vec(at, where);
    const atOrigin = isOrigin(at);
    if(!atOrigin && Array.isArray(at) && at.every(Number.isFinite)){
        const constant = `${name.toUpperCase()}_P`;
        defs.push(`const vec3 ${constant} = ${center};`);
        center = constant;
    }

    const relative = atOrigin ? 'p' : `p - ${center}`;
    const translationOnly = !rotate && scale === null;
    const distanceScale = scale === null ? null : smallestScale(scale, where);
    let local = relative;
    if(!translationOnly){
        let q = relative;
        if(rotate) q = rotatePoint(q, rotate.axis, rotate.angle);
        if(scale !== null) q = scalePoint(q, scale);
        defs.push(`vec3 toLocal_${name}(vec3 p){\n    return ${q};\n}`);
        local = `toLocal_${name}(p)`;
    }
    return {center, relative, local, distanceScale, translationOnly};
}


//-------------------------------------------------
// one entry -> its GLSL, and a few facts about it
//-------------------------------------------------

//A shape measures distance in its own coordinates. Convert it back to
//world units before returning it, for the sdf, the march and the bound.
function distanceFunction(name, write, dataFor, {local, distanceScale}){
    const body = new Body(dataFor);
    const q = body.let('vec3', local);
    let result = write(body, q);
    if(distanceScale) result = `${factor(result)}*${distanceScale}`;
    return `float ${name}(vec3 p){\n${body.text(result)}\n}`;
}

function writeBound(node, shape, dataFor, frame){
    //An explicit bound uses the object's position alone. The shape's own
    //bound turns and scales with it.
    const name = `bound_${node.name}`;
    if(node.bound) return `float ${name}(vec3 p){\n    vec3 q = ${frame.relative};\n    return ${bodyText(node.bound)};\n}`;
    if(shape.bound) return distanceFunction(name, shape.bound, dataFor, frame);
    return null;
}

// Named formulas are shared across the scene. Each object supplies its
// own parameters and projection through a value-and-gradient function.
function writeFormula(f, object, defs, formulas){
    const prev = formulas.get(f.name);
    if(prev && prev.text !== f.text){
        fail(`'${object}': two different GLSL functions are named '${f.name}' (${f.from}). `
           + `The other is from ${prev.from}, for '${prev.object}'. Rename one.`);
    }
    if(prev) return;
    formulas.set(f.name, {...f, object});
    if(!f.shared) defs.push(f.text);
}

function varietyWriter(object, defs, {formulas, inputs}){
    // A variety may occur in the distance, the bound and the clipped sheet.
    const names = new Map();
    let next = 1;
    return function dataFor(write){
        if(names.has(write)) return names.get(write);

        // data2_a belongs to a, while data_a2 belongs to a2.
        let name;
        do {
            name = `data${next === 1 ? '' : next}_${object}`;
            next++;
        } while(inputs.has(name));

        const {text, formula} = write(name);
        if(formula) writeFormula(formula, object, defs, formulas);
        defs.push(text);
        names.set(write, name);
        return name;
    };
}

// Each entry supplies either an environment hit or a region lookup.
function writeObject(node, helpers, environment){
    const {name} = node, isSurface = node.__node === 'surface';
    const defs = [];
    const frame = placement(node, defs);
    const {center, local, translationOnly} = frame;
    const {shape, clip} = node;
    // The intersection supplies the bound for either kind of object.
    const s = clip && !shape.regions ? shape.intersect(clip) : shape;
    const dataFor = varietyWriter(name, defs, helpers);
    if(s.regions) return writeSeveral(node, s, frame, defs, dataFor);

    const region = {
        name, NAME: name.toUpperCase(), local, surface: isSurface,
        material: node.material, front: node.front, back: node.back,
        nestedIn: node.nestedIn ?? null,
        data: s.data ?? [], dataFor,
    };
    // A backdrop or lamp has no interior. Its exact hit supplies the
    // identity and normal directly, without a slot in the SDF array.
    const traced = !node.keep && !!s.trace && translationOnly && !node.material?.index;
    if(traced && node.bound) fail(`'${name}' is intersected exactly. Remove its march bound.`);
    const light = traced && node.material?.emits ? s.light?.(center) : null;
    if(environment && traced && s.normal && !isSurface && !node.nestedIn &&
       !node.material.hasMedium && !node.material.scatters){
        return {
            name, defs, regions: [region], light,
            intersection: s.trace(center), normal: s.normal(local),
        };
    }
    if(!s.dist) fail(`'${name}': a trace-only shape needs an untransformed solid in lights or environment with no interior medium. Translation is allowed.`);

    // A solid gains a cut face. A surface keeps its original normal right to the rim.
    const sdf = distanceFunction(`sdf_${name}`, isSurface ? shape.dist : s.dist, dataFor, frame);
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '') + sdf);

    const signed = `sdf_${name}(p)`;
    let distance = `abs(${signed})`;
    if(isSurface && clip){
        // Stop on either face, only inside the clip. No cap across the cut.
        function clippedSheet(b, p){
            const d = b.let('float', shape.dist(b, p));
            return `max(abs(${d}), ${clip.dist(b, p)})`;
        }
        defs.push(distanceFunction(`march_${name}`, clippedSheet, dataFor, frame));
        distance = `march_${name}(p)`;
    }

    const bound = !traced && writeBound(node, s, dataFor, frame);
    if(bound) defs.push(bound);
    if(traced) defs.push(`float trace_${name}(Ray ray){\n    return ${s.trace(center)};\n}`);

    if(node.keep){
        // Evaluate expensive predicates only close to the candidate sheet.
        // Rejected samples must stay outside the hit lookup tolerance.
        const test = bodyText(node.keep);
        const setup = locals(test, region);
        defs.push(`bool keep_${name}(vec3 p){
${setup}    return ${test};
}
float filtered_${name}(vec3 p){
    float gap = ${distance};
    float skip = 2.0*HIT_TOLERANCE;
    if(gap >= skip) return gap;
    return keep_${name}(p) ? gap : skip;
}`);
        distance = `filtered_${name}(p)`;
    }
    // Only solids can have a negative entry in the region lookup.
    const regionDistance = isSurface ? distance : signed;
    return {
        name, defs, regions: [region], bounded: !!bound,
        lookup: `    gSDF[ID_${region.NAME}] = ${regionDistance};`,
        march: traced ? null : marchStep(name, bound, distance),
        trace: traced ? `    d = min(d, trace_${name}(ray));` : null,
        light,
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
function writeSeveral(node, s, frame, defs, dataFor){
    const {local, distanceScale} = frame;
    const {name} = node;
    const names = s.regions.map(r => `${name}_${r}`), list = names.join(', ');
    const b = new Body(dataFor);
    const q = b.let('vec3', local);
    const {clip} = node;
    const cut = clip && b.let('float', clip.dist(b, q));
    const lines = [...b.lines, `    ${s.fill(b, q, names)}`];
    if(cut) for(const n of names) lines.push(`    ${n} = max(${n}, ${cut});`);
    if(distanceScale) for(const n of names) lines.push(`    ${n} *= ${distanceScale};`);
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '')
        + `void sdf_${name}(vec3 p, ${names.map(n => `out float ${n}`).join(', ')}){\n${lines.join('\n')}\n}`);
    for(const n of names){
        defs.push(`float sdf_${n}(vec3 p){
    float ${list};
    sdf_${name}(p, ${list});
    return ${n};
}`);
    }

    const bound = writeBound(node, s, dataFor, frame);
    if(bound) defs.push(bound);

    const regions = names.map((n, i) => ({
        name: n, NAME: n.toUpperCase(), local, surface: false, data: [],
        material: node.materials[s.regions[i]], nestedIn: null,
    }));
    const slots = regions.map(r => `gSDF[ID_${r.NAME}]`);
    return {
        name, defs, regions, bounded: !!bound,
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

// Read each face separately. Keep comments in the emitted GLSL, but ignore
// them and member names such as color.q when looking for material inputs.
function locals(text, region){
    const code = bareCode(text);
    const names = new Set(code.match(/\b[A-Za-z_]\w*/g));
    const data = region.data.filter(d => names.has(d.name));
    if(names.has('geometryData') && !data.some(d => d.name === 'geometryData')){
        fail('geometryData requires a variety shape');
    }
    if(!names.has('q') && !data.length) return '';

    const declarations = /\b(?:float|int|uint|bool|[biu]?vec[234]|mat[234](?:x[234])?)\s+(\w+)/g;
    for(const [, name] of code.matchAll(declarations)){
        if(name === 'q' || data.some(d => d.name === name)){
            fail(`material '${region.name}': '${name}' is already provided by the object. Rename your local variable.`);
        }
    }

    return `    vec3 q = ${region.local};\n`
         + data.map(d => `    ${d.type} ${d.name} = ${d.call('q', region.dataFor)};\n`).join('');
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
                             'sdf_Scene', 'trace_Scene', 'trace_Environment', 'environmentSurface', 'numLights', 'numSphereLights', 'lightSphere', 'numQuadLights', 'lightQuad']);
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
        if(objects.some(o => o.intersection && o.name === r.nestedIn)) fail(`'${r.name}': an environment has no interior to nest inside`);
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
        lists.push(`#define SCENE_SUBSURFACE\nbool insideOf(int id, vec3 p){\n${byId(regions, inside, 'false')}\n}`);
    }
    if(media.length){
        lists.push(`#define SCENE_HAS_MEDIA\nbool isMedium(int id){ return ${media.map(r => `id == ID_${r.NAME}`).join(' || ')}; }`);
        lists.push(`float indexFieldOf(int id, vec3 p){\n${byId(media, r => `indexField_${r.name}(${r.local})`, '1.0')}\n}`);
    }
    if(ambient) lists.push('#define SCENE_AMBIENT_MEDIUM\n' + ambientMedium(ambient));
    return [banner('Object lookup'), ...lists].join('\n\n');
}

function nearestHit(signature, steps){
    return `float ${signature}{
    float d = maxDist;
${steps.join('\n')}
    return d;
}`;
}

// Test distances first. Compute a normal and material only at the winning hit.
function writeEnvironment(entries){
    const traces = [], surfaces = [];
    for(const {intersection, normal, regions: [r]} of entries){
        traces.push(`    t = ${intersection};
    if(t < stop){ stop = t; id = ID_${r.NAME}; }`);
        surfaces.push(`    if(id == ID_${r.NAME}){
        n = ${normal};
        return material_${r.name}(p, n).surface;
    }`);
    }
    return `#define SCENE_ENVIRONMENT
int trace_Environment(Ray ray, inout float stop){
    int id = ID_NONE;
    float t;
${traces.join('\n')}
    return id;
}

Surface environmentSurface(int id, vec3 p, out vec3 n){
${surfaces.join('\n')}
    n = vec3(0.);
    return defaultSurface();
}`;
}

// Each kind supplies just its own count and zero-based lookup.
function lightTable(kind, entries){
    const choices = entries.map((entry, i) => i === entries.length - 1
        ? `    return ${entry};` : `    if(i == ${i}) return ${entry};`);
    return `#define SCENE_${kind.toUpperCase()}S
int num${kind}Lights(){ return ${entries.length}; }
${kind}Light light${kind}(int i){
${choices.join('\n')}
}`;
}

function writeScene(objects){
    const steps = [], traces = [], spheres = [], quads = [];
    for(const {march, trace, light} of objects){
        if(march) steps.push(march);
        if(trace) traces.push(trace);
        if(light?.sphere) spheres.push(light.sphere);
        if(light?.quad) quads.push(light.quad);
    }

    const out = [banner('Scene intersections')];
    if(steps.length) out.push('#define SCENE_MARCH\n' + nearestHit('sdf_Scene(vec3 p)', steps));
    if(traces.length) out.push('#define SCENE_EXACT\n' + nearestHit('trace_Scene(Ray ray)', traces));
    if(spheres.length || quads.length) out.push(banner('Light aiming'));
    if(spheres.length) out.push(lightTable('Sphere', spheres));
    if(quads.length) out.push(lightTable('Quad', quads));
    return out.join('\n\n');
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

    const formulas = new Map();
    const inputs = new Set([...knobs, ...fields].map(input => input.name));
    const all = entries.map((entry, i) => writeObject(entry, {formulas, inputs}, i >= subjectList.length));
    const objects = all.filter(o => !o.intersection);
    const environment = all.filter(o => o.intersection);
    const regions = objects.flatMap(o => o.regions);
    const ids = regions.concat(environment.flatMap(o => o.regions));
    const walk    = regions.some(r => !r.surface && r.material.scatters);
    checkScene(all, ids, knobs, fields);

    // Material inputs can request additional evaluators.
    for(const obj of all) obj.materials = obj.regions.map(writeMaterial);
    const media = regions.filter(r => r.material?.index);
    const out = [...description.sources];

    // Scene helpers may call fields, and fields may call scene helpers.
    if(description.glsl.length && fields.length){
        out.push(fields.map(f => {
            const params = f.parameters.map(({type,name}) => ', ' + type + ' ' + name).join('');
            return `${f.type} ${f.name}(vec3 q${params});`;
        }).join('\n'));
    }
    for(const block of description.glsl) out.push(bodyText(block));     //the scene's own helper GLSL

    out.push(banner('Objects, inner to outer') + `\n\n`
        + ids.map((r, i) => `const int ID_${r.NAME} = ${i};`).join('\n')
        + `\n\nconst int N_OBJ = ${regions.length};\nfloat gSDF[N_OBJ];`);

    if(fields.length) out.push(fields.map(f => f.body).join('\n\n'));
    if(media.length)  out.push(media.map(r => `float indexField_${r.name}(vec3 q){\n    return ${r.material.index};\n}`).join('\n\n'));
    const shared = [...formulas.values()].filter(f => f.shared);
    if(shared.length) out.push(shared.map(f => f.text).join('\n\n'));

    for(const object of all){
        out.push([banner(object.name), ...object.defs, ...object.materials].join('\n\n'));
    }

    out.push(writeLists(objects, regions, walk, media, ambient));
    if(environment.length) out.push(writeEnvironment(environment));
    out.push(writeScene(all));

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
    return {glsl, knobs, target, sky: description.sky, march: description.march};
}
