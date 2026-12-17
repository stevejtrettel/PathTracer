//-------------------------------------------------
// WRITING THE SCENE
//
// a scene.js builds SDF subjects and traced lamps and backdrops. emit() turns
// the list into the GLSL the tracer needs (glsl/tracer/trace/hit.glsl):
//
//   for each object, in order    its position, SDF, bound and material
//   then the lists               sdfAll, sdfOf, isSheet, materialOf
//   then the scene               sdf_Scene for subjects, trace_Lights and trace_Environment
//                                for backdrops and lamps, and light sampling
//
// Shapes write their distance and bound. materials.js supplies the GLSL
// for each material and tells us which kinds of transport it needs.
//-------------------------------------------------

import {wrapGLSL} from './wrapGLSL.js';
import {bareCode} from './readGLSL.js';
import {indent, commentLines, bodyText, vec, isOrigin, rotatePoint, scalePoint, smallestScale, factor, lit} from './glsl.js';
import {materialBody, ambientMedium} from './materials.js';
import {expandObjects} from './transforms.js';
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
// A relative point is measured from the object's center in its parent frame.
// A local point also undoes the object's initial rotation and scale.
function translation(name, at, defs, point = 'p'){
    const where = `'${name}'`;
    let center = vec(at, where);
    const atOrigin = isOrigin(at);
    if(!atOrigin && Array.isArray(at) && at.every(Number.isFinite)){
        const constant = `${name.toUpperCase()}_P`;
        defs.push(`const vec3 ${constant} = ${center};`);
        center = constant;
    }

    return {center, relative: atOrigin ? point : `${point} - ${center}`};
}

function placement({name, at, initial, transforms}, defs){
    const {rotate, scale} = initial;
    const where = `'${name}'`;
    // Undo the outermost placement first. Each scale contributes its
    // smallest stretch to the conservative world-space distance.
    let point = 'p';
    const scales = [];
    for(let i = transforms.length - 1; i >= 0; i--){
        const step = transforms[i];
        if(step.at !== undefined) point = `${point} - ${vec(step.at, where)}`;
        else if(step.axis) point = rotatePoint(point, step.axis, step.angle);
        else {
            point = scalePoint(point, step.scale);
            scales.push(smallestScale(step.scale, where));
        }
    }
    const {relative} = translation(name, at, defs, point);
    const boundScale = scales.join('*') || null;
    if(scale !== null) scales.push(smallestScale(scale, where));
    const distanceScale = scales.join('*') || null;
    let local = relative;
    if(rotate || scale !== null || transforms.length){
        let q = relative;
        if(rotate) q = rotatePoint(q, rotate.axis, rotate.angle);
        if(scale !== null) q = scalePoint(q, scale);
        defs.push(`vec3 toLocal_${name}(vec3 p){\n    return ${q};\n}`);
        local = `toLocal_${name}(p)`;
    }
    return {relative, local, distanceScale, boundScale};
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
    // An explicit bound encloses the initial placement. Subsequent methods
    // and groups move the entire bound along with the object.
    const name = `bound_${node.name}`;
    if(node.bound){
        const bound = bodyText(node.bound);
        const result = frame.boundScale ? `${factor(bound)}*${frame.boundScale}` : bound;
        return `float ${name}(vec3 p){\n    vec3 q = ${frame.relative};\n    return ${result};\n}`;
    }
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

// A lamp or backdrop supplies an exact hit, normal and surface finish.
// It never adds a distance, bound or medium to the subject list.
function writeTraced(entry, name){
    const defs = [];
    const {center, relative} = translation(name, entry.at, defs);
    const region = {
        name, NAME: name.toUpperCase(), local: relative,
        material: entry.material, data: entry.data,
    };
    return {
        name, defs, regions: [region],
        enabled: entry.enabled,
        intersection: entry.intersection(center), normal: entry.normal(relative),
        light: entry.light?.(center),
    };
}

function writeObject(node, helpers){
    const {name, shape, clip} = node;
    const isSurface = node.__node === 'surface';
    const defs = [];
    const frame = placement(node, defs);
    const {local} = frame;
    const s = clip && !shape.regions ? shape.intersect(clip) : shape;
    const dataFor = varietyWriter(name, defs, helpers);
    if(s.regions) return writeSeveral(node, s, frame, defs, dataFor);

    const region = {
        name, NAME: name.toUpperCase(), local, surface: isSurface,
        distanceScale: frame.distanceScale,
        material: node.material, front: node.front, back: node.back,
        nestedIn: node.nestedIn ?? null,
        data: s.data ?? [], dataFor,
    };
    // A solid gains a cut face. A surface keeps its original normal right to the rim.
    const sdf = distanceFunction(`sdf_${name}`, isSurface ? shape.dist : s.dist, dataFor, frame);
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '') + sdf);

    const bound = writeBound(node, s, dataFor, frame);
    if(bound) defs.push(bound);

    const signed = `sdf_${name}(p)`;
    let distance = () => `abs(${signed})`;
    if(isSurface && clip){
        // Stop on either face, only inside the clip. Both fields are in
        // world units. Often the clip itself is already the march bound.
        if(!node.bound && s.bound === clip.dist){
            distance = (cut = `bound_${name}(p)`) => `max(abs(${signed}), ${cut})`;
        }else{
            const cut = `clip_${name}`;
            if(helpers.inputs.has(cut)) fail(`'${cut}' is already defined by the scene. Rename the field.`);
            defs.push(distanceFunction(cut, clip.dist, dataFor, frame));
            distance = () => `max(abs(${signed}), ${cut}(p))`;
        }
    }

    if(node.keep){
        // Evaluate expensive predicates only close to the candidate sheet.
        // Rejected samples must stay outside the hit lookup tolerance.
        const test = bodyText(node.keep);
        const setup = locals(test, region);
        defs.push(`bool keep_${name}(vec3 p){
${setup}    return ${test};
}
float filtered_${name}(vec3 p){
    float gap = ${distance()};
    float skip = 2.0*HIT_TOLERANCE;
    if(gap >= skip) return gap;
    return keep_${name}(p) ? gap : skip;
}`);
        distance = () => `filtered_${name}(p)`;
    }
    // Only solids can have a negative entry in the region lookup.
    const regionDistance = isSurface ? distance() : signed;
    return {
        name, defs, regions: [region], bounded: !!bound,
        lookup: `    gSDF[ID_${region.NAME}] = ${regionDistance};`,
        march: marchStep(name, bound, distance, !node.bound && s.displaced),
    };
}

// Far from a bounded object we can step without evaluating its shape.
function marchStep(name, bound, distance, displaced){
    if(!bound) return `    d = min(d, ${distance()});`;
    // A displacement's own bound encloses even the tallest peak. Keep
    // using it until the marcher is within the hit tolerance of that shell.
    const margin = displaced ? 'HIT_TOLERANCE' : 'BOUND_MARGIN';
    return `    float b_${name} = bound_${name}(p);
    d = min(d, (b_${name} > ${margin}) ? b_${name} : ${distance(`b_${name}`)});`;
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
        name: n, NAME: n.toUpperCase(), local, distanceScale, surface: false, data: [],
        material: node.materials[s.regions[i]], nestedIn: null,
    }));
    const slots = regions.map(r => `gSDF[ID_${r.NAME}]`);
    return {
        name, defs, regions, bounded: !!bound,
        lookup: `    sdf_${name}(p, ${slots.join(', ')});`,
        march: marchSeveral(name, bound, names),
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

// Differentiate in the world tangent plane, sampling the field in the
// same local frame as the pigment. Positive depth cuts inward, so add
// the gradient. This runs only at a hit, never in the march loop.
function writeBump(r, name, pattern){
    const height = 'bumpHeight_' + name;
    const value = pattern.__field ? `${pattern.name}(q)` : bodyText(pattern);
    return `float ${height}(vec3 p){
${locals(value, r)}    return ${value};
}
vec3 bumpNormal_${name}(vec3 p, vec3 n, float depth){
    if(depth == 0.0 || dot(n,n) == 0.0) return n;
    vec3 u, v;
    tangentFrame(n,u,v);
    float stepSize = NORMAL_EPS * ${r.distanceScale ?? '1.0'};
    float h = ${height}(p);
    float du = ${height}(p + stepSize*u) - h;
    float dv = ${height}(p + stepSize*v) - h;
    return normalize(n + (depth/NORMAL_EPS)*(du*u + dv*v));
}
`;
}

function writeMaterial(r, inputs){
    // Each face or .where() branch can have its own pattern. Only the
    // selected material evaluates its bump at the hit.
    const helpers = new Map();
    function bump({pattern, depth}){
        if(!helpers.has(pattern)){
            const name = `${helpers.size}_${r.name}`;
            for(const prefix of ['bumpNormal_', 'bumpHeight_']){
                if(inputs.has(prefix + name)) fail(`'${prefix + name}' is already a generated bump helper`);
            }
            helpers.set(pattern, name);
        }
        return `    n = bumpNormal_${helpers.get(pattern)}(p, n, ${lit('float', depth)});`;
    }
    const definitions = () => Array.from(helpers, ([pattern, name]) => writeBump(r, name, pattern)).join('');
    if(r.surface){
        const front = materialBody(r.front, bump), back = materialBody(r.back, bump);
        const branch = front === back ? '' :
            `    if(front){\n${indent(locals(front, r) + front, 4)}\n    }\n`;
        return definitions() + `Material material_${r.name}(vec3 p, inout vec3 n, bool front){\n`
             + `${branch}${locals(back, r)}${back}\n}`;
    }
    //where light bends, the index is a function of its own, and the material calls it
    const body = materialBody(r.material, bump, r.material.index ? `indexField_${r.name}(${r.local})` : null);
    return definitions() + `Material material_${r.name}(vec3 p, inout vec3 n){\n${locals(body, r)}${body}\n}`;
}


//-------------------------------------------------
// the whole scene
//-------------------------------------------------

//what can only be seen with the whole list in hand
function checkScene(objects, regions, fields){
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
    // Field names are literal GLSL identifiers. Knobs have a private prefix.
    const globals = new Set(['ID_NONE', 'N_OBJ', 'gSDF', 'sdfAll', 'sdfOf', 'isSheet', 'materialOf',
                             'sdf_Scene', 'trace_Lights', 'trace_Environment', 'environmentSurface', 'numLights', 'numSphereLights', 'lightSphere', 'numQuadLights', 'lightQuad']);
    for(const r of regions){
        globals.add(`ID_${r.NAME}`);
        globals.add(`material_${r.name}`);
        globals.add(`sdf_${r.name}`);
    }
    for(const object of objects){
        globals.add(`sdf_${object.name}`);
        if(object.bounded) globals.add(`bound_${object.name}`);
    }
    for(const k of fields){
        if(globals.has(k.name)) fail(`'${k.name}' is already defined by the tracer or generated scene. Rename the field.`);
        if(seen.has(k.name.toUpperCase())) fail(`'${k.name}' is both a field and an object or region. Rename one.`);
    }
}

// Only subject regions participate in containment, from inner to outer.
function checkNesting(regions){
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
        const children = r => regions.filter(child => child.nestedIn === r.name);
        function inside(r){
            if(r.surface) return 'false';
            const tests = [`sdf_${r.name}(p) < 0.0`];
            for(const child of children(r)) tests.push(`sdf_${child.name}(p) >= 0.0`);
            return tests.join(' && ');
        }
        lists.push(`#define SCENE_SUBSURFACE\nbool insideOf(int id, vec3 p){\n${byId(regions, inside, 'false')}\n}`);
        // Signed distance estimate for the same region difference. Keep the
        // short-circuit membership test above for endpoint checks and bisection.
        function distance(r){
            let d = `sdf_${r.name}(p)`;
            for(const child of children(r)) d = `max(${d}, -sdf_${child.name}(p))`;
            return d;
        }
        lists.push(`#ifdef MARCH_INTERIOR\nfloat regionDistance(int id, vec3 p){\n${byId(regions, distance)}\n}\n#endif`);
    }
    if(media.length){
        lists.push(`#define SCENE_HAS_MEDIA\nbool isMedium(int id){ return ${media.map(r => `id == ID_${r.NAME}`).join(' || ')}; }`);
        lists.push(`float indexFieldOf(int id, vec3 p){\n${byId(media, r => `indexField_${r.name}(${r.local})`, '1.0')}\n}`);
    }
    if(ambient) lists.push('#define SCENE_AMBIENT_MEDIUM\n' + ambientMedium(ambient));
    return [banner('Object lookup'), ...lists].join('\n\n');
}

function marchScene(objects){
    return `#define SCENE_MARCH
float sdf_Scene(vec3 p){
    float d = maxDist;
${objects.map(o => o.march).join('\n')}
    return d;
}`;
}

// Each list can shorten the same ray. ID_NONE means it found no closer hit.
function writeTrace(name, entries){
    const traces = entries.map(({intersection, enabled, regions: [r]}) => {
        const distance = enabled ? `${enabled} ? ${intersection} : maxDist` : intersection;
        return `    t = ${distance};
    if(t < stop){ stop = t; id = ID_${r.NAME}; }`;
    });
    return `int ${name}(Ray ray, inout float stop){
    int id = ID_NONE;
    float t;
${traces.join('\n')}
    return id;
}`;
}

// Both lists share the material lookup for the winning hit.
function writeEnvironment(lights, backdrops){
    const surfaces = [...lights, ...backdrops].map(({normal, regions: [r]}) =>
        `    if(id == ID_${r.NAME}){
        n = ${normal};
        return material_${r.name}(p, n).surface;
    }`);
    const sections = [];
    if(lights.length) sections.push('#define SCENE_LIGHT_TRACE\n' + writeTrace('trace_Lights', lights));
    sections.push('#define SCENE_ENVIRONMENT\n' + writeTrace('trace_Environment', backdrops));
    sections.push(`Surface environmentSurface(int id, vec3 p, out vec3 n){
${surfaces.join('\n')}
    n = vec3(0.0);
    return defaultSurface();
}`);
    return sections.join('\n\n');
}

// Each kind supplies just its own count and zero-based lookup.
function lightTable(kind, entries){
    // Keep static tables unchanged. In a switchable table, each active
    // entry consumes one index. Disabled entries have no sampling weight.
    const toggles = entries.filter(e => e.enabled);
    const fixed = entries.length - toggles.length;
    const terms = toggles.map(e => `int(${e.enabled})`);
    if(fixed) terms.unshift(fixed);
    const count = terms.join(' + ');
    const choices = entries.map(({value, enabled}, i) => {
        if(i === entries.length - 1) return `    return ${value};`;
        if(!toggles.length) return `    if(i == ${i}) return ${value};`;
        const next = `if(i == 0) return ${value}; i--;`;
        return enabled ? `    if(${enabled}){ ${next} }` : `    ${next}`;
    });
    return `#define SCENE_${kind.toUpperCase()}S
int num${kind}Lights(){ return ${count}; }
${kind}Light light${kind}(int i){
${choices.join('\n')}
}`;
}

function writeLights(lights){
    const spheres = [], quads = [];
    for(const {light, enabled} of lights){
        if(light?.sphere) spheres.push({value: light.sphere, enabled});
        if(light?.quad) quads.push({value: light.quad, enabled});
    }
    const out = [];
    if(spheres.length || quads.length) out.push(banner('Light aiming'));
    if(spheres.length) out.push(lightTable('Sphere', spheres));
    if(quads.length) out.push(lightTable('Quad', quads));
    return out.join('\n\n');
}

export function emit(description){
    if(!description || !description.__scene) fail('emit() takes what a scene.js exports: scene({...})');
    const {objects: subjectList, lights: lightEntries, environment: envEntries, knobs, fields, ambient} = description;
    const formulas = new Map();
    const inputs = new Set([...knobs, ...fields].map(input => input.uniform ?? input.name));
    const helpers = {formulas, inputs};
    const objects = expandObjects(subjectList).map(entry => writeObject(entry, helpers));

    // Subject names are public (nestedIn, region IDs). Give a conflicting
    // lamp or backdrop a private name without changing the preset itself.
    const used = new Set(['NONE', 'SCENE', ...inputs].map(name => name.toUpperCase()));
    for(const object of objects){
        used.add(object.name.toUpperCase());
        for(const region of object.regions) used.add(region.NAME);
    }
    function traced(entry){
        let name = entry.name;
        for(let i = 1; used.has(name.toUpperCase()); i++) name = `env${i}_${entry.name}`;
        used.add(name.toUpperCase());
        return writeTraced(entry, name);
    }
    // Both lists stop the march. Only explicit lamps guide diffuse bounces.
    const lights = lightEntries.map(traced);
    const backdrops = envEntries.map(traced);
    const environment = [...lights, ...backdrops];
    const all = [...objects, ...environment];
    const regions = objects.flatMap(o => o.regions);
    const ids = regions.concat(environment.flatMap(o => o.regions));
    const walk    = regions.some(r => !r.surface && r.material.scatters);
    checkScene(all, ids, fields);
    checkNesting(regions);

    // Material inputs can request additional evaluators.
    for(const obj of all) obj.materials = obj.regions.map(r => writeMaterial(r, inputs));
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
    out.push(banner('Scene intersections'));
    if(environment.length) out.push(writeEnvironment(lights, backdrops));
    out.push(marchScene(objects), writeLights(lights));

    //Orbit around the average of the subjects with known positions.
    const subjects = subjectList.filter(o => Array.isArray(o.at) && o.at.every(x => typeof x === 'number'));
    const target = [0, 0, 0];
    for(const subject of subjects){
        for(let i = 0; i < 3; i++) target[i] += subject.at[i];
    }
    if(subjects.length){
        for(let i = 0; i < 3; i++) target[i] /= subjects.length;
    }

    const glsl = wrapGLSL(out.join('\n\n') + '\n');
    return {glsl, knobs, target, sky: description.sky, march: description.march};
}
