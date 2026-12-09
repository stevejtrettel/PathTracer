//-------------------------------------------------
// THE EMITTER — a scene description -> the GLSL scene chunk
//
// Emits glue and structure only, never math (docs/generator.md). The output
// follows the settled conventions of §2.7 exactly; the regression gate is the
// committed goldens (`npm run gen -- --goldens`).
//
// The work splits in two: plan.js turns each node into a plain UNIT record,
// and this file validates the plan, prints the sections in the fixed order of
// the hand files, and merges settings.
//
// emit(description, settings) returns {scene, settings} — exactly the input
// createScene() wants. The description is SELF-CONTAINED (scene() drained the
// knob/field registries onto it), so emit is pure: same inputs, same chunk,
// any number of times. Knob DECLARATIONS come from the description; current
// VALUES come from settings (the file Save-to-Scene writes).
//-------------------------------------------------

import {pad, commentLines, indent} from './fmt.js';
import {resolveGlsl, bodyText, valueText} from './glslTag.js';
import {isMat, isChoice, choiceLeaves, matKind, matIsMedium, SURF_FIELDS, MEDIUM_FIELDS, SURF_TYPES, MEDIUM_TYPES} from './materials.js';
import {planNode, knobFor} from './plan.js';


//-------------------------------------------------
// text helpers
//-------------------------------------------------

function sectionHeader(title){
    const lines = title.split('\n').map(l => `// ${l}`.trimEnd()).join('\n');
    return `//---------------------------------------------------------------------\n${lines}\n//---------------------------------------------------------------------`;
}

//the 4-tap: always the numerical gradient of the region's own SIGNED sdf, in
//world coordinates — transforms baked in the sdf are handled by the chain rule
const norm4tap = (name) =>
`Vector normal_${name}(vec3 p){
    vec2 k = vec2(1.0,-1.0)*0.5773;
    return Vector(p, normalize( k.xyy*sdf_${name}(p + k.xyy*NRM_E) + k.yyx*sdf_${name}(p + k.yyx*NRM_E)
                              + k.yxy*sdf_${name}(p + k.yxy*NRM_E) + k.xxx*sdf_${name}(p + k.xxx*NRM_E) ));
}`;


//-------------------------------------------------
// sections — printed in the fixed order of the hand files:
// includes, authored blocks, ids, consts, fields, sdfs, [insideOf],
// [bounds], normals, materials, [traces], dispatchers, entry points
//-------------------------------------------------

function idsSection(regions){
    const w = Math.max(...regions.map(r => `ID_${r.NAME}`.length));
    const ids = regions.map((r, i) => `const int ${pad(`ID_${r.NAME}`, w)} = ${i};`).join('\n');
    return `//--- the objects, in declaration order (= containment priority, inner to outer)\n`
         + `${ids}\n\nconst int N_OBJ = ${regions.length};\nfloat gSDF[N_OBJ];`;
}

function constsSection(units){
    //a unit can have no rows at all: a knob-driven position is written inline
    const blocks = units.filter(u => u.consts.length || u.constsExtra).map(u => {
        if(!u.consts.length) return u.constsExtra;
        const tw = Math.max(...u.consts.map(c => c.type.length));
        const nw = Math.max(...u.consts.map(c => c.name.length));
        let block = u.consts.map(c => `const ${pad(c.type, tw)} ${pad(c.name, nw)} = ${c.text};`).join('\n');
        if(u.constsExtra) block += '\n' + u.constsExtra;
        return block;
    });
    return `//--- placement and shape parameters ----------------------------------\n` + blocks.join('\n\n');
}

function fieldsSection(fields){
    return sectionHeader('the fields — shared functions of a local point,\n'
        + ' usable by sdfs (displacement) and materials (colour) alike')
        + '\n\n' + fields.map(f => f.body).join('\n\n');
}

function sdfsSection(units){
    //shared defs (a variety formula's transpiled twins) print ONCE, however
    //many objects reference the formula — first declaration order, keyed;
    //the same key must always carry the same text
    const shared = [];
    const seen   = new Map();
    for(const u of units){
        for(const s of (u.sharedDefs ?? [])){
            const prev = seen.get(s.key);
            if(prev === undefined){ seen.set(s.key, s.text); shared.push(s.text); }
            else if(prev !== s.text){
                throw new Error(`scenegen: shared def '${s.key}' emitted with two different bodies`);
            }
        }
    }
    return sectionHeader('the region sdfs') + '\n\n'
        + (shared.length ? shared.join('\n\n') + '\n\n' : '')
        + units.map(u => u.sdfDefs).join('\n\n');
}

//the curved-light media (docs/curved-light-scenegen.md). A medium is an object
//whose interior IOR is a position-varying field; each such region contributes
//    float indexField_<name>(vec3 q)      the index n, in the object's own frame
// and the two id-keyed dispatchers the ODE marcher reads off path.region:
//    bool  isMedium(int id)               is this region a curved medium?
//    float indexFieldOf(int id, vec3 p)   -> indexField_<name>(p - <NAME>_P)
// The field function is the SINGLE source: indexFieldOf calls it (odeMarch), and
// the region's own medium_ IOR is emitted as the same call (the dynamic wall, so
// Snell at the surface matches the interior eikonal — one field, no duplication).
// Emitted BEFORE the sdfs/materials so both dispatchers and the wall can call it.
function mediumSection(media){
    //q is the object's own local frame — the field is authored in it, same as a
    //material body. A single-expression field: `return <expr>;`
    const fieldFns = media.map(r =>
        `float indexField_${r.name}(vec3 q){\n    return ${r.fieldBody};\n}`);

    const isMedium = `bool isMedium(int id){ return ${media.map(r => `id == ID_${r.NAME}`).join(' || ')}; }`;

    //the dispatcher reads the field at the region's OWN local point (a group
    //slot's is its group's placement; a rotated/scaled object's is toLocal_,
    //which the sdfs section defines further down — hence the prototype)
    //(named from the point itself: a group's regions share the group's toLocal_)
    const protos = [...new Set(media.filter(r => r.localPoint.startsWith('toLocal_'))
        .map(r => `vec3 ${r.localPoint.replace('(p)', '(vec3 p)')};`))];
    const rows = media.map(r =>
        `    if(id == ID_${r.NAME}){ return indexField_${r.name}(${r.localPoint}); }`).join('\n');
    const indexFieldOf = `float indexFieldOf(int id, vec3 p){\n${rows}\n    return 1.0;   //not a medium: vacuum\n}`;

    return sectionHeader('the media — a per-region varying index the ODE marcher bends light through')
        + '\n\n' + fieldFns.join('\n\n') + '\n\n' + isMedium + '\n\n'
        + (protos.length ? protos.join('\n') + '\n' : '') + indexFieldOf;
}

//"is p inside region k" — NOT sdf < 0 when regions nest: the shell's solid
//contains the core, so its interior must EXCLUDE it (declared via nestedIn,
//never inferred). Emitted only when the scene scatters: this is the medium
//walk's hottest query, and non-scattering scenes compile the walk away.
function insideSection(regions){
    const rows = regions.map(r => {
        if(r.sheet) return `bool inside_${r.name}(vec3 p){ return false; }   //a sheet has no interior`;
        const excl = regions.filter(x => x.nestedIn === r.name)
            .map(x => ` && sdf_${x.name}(p) >= 0.0`).join('');
        return `bool inside_${r.name}(vec3 p){ return sdf_${r.name}(p) < 0.0${excl}; }`;
    });
    return sectionHeader('which region contains a point\n'
        + ' needed only because this scene scatters (SCENE_SUBSURFACE): each test\n'
        + ' names only the regions actually nested inside it')
        + '\n\n' + rows.join('\n');
}

function boundsSection(units){
    const bounded = units.filter(u => u.boundDef);
    if(!bounded.length) return null;
    return sectionHeader('the bounds — the acceleration structure (sdf_Scene only; sdfAll stays exact)')
        + '\n\n' + bounded.map(u => u.boundDef).join('\n\n');
}

function normalsSection(regions){
    return sectionHeader('the normals — the 4-tap of each region\'s own sdf, in world coordinates')
        + '\nconst float NRM_E = 0.0002;\n\n'
        + regions.map(r => norm4tap(r.name)).join('\n\n');
}

//aligned `<lhs>.<field> = <value>;` rows for the fields a bundle sets, in
//the struct's own declaration order. `types` maps each field to its GLSL
//type, so a knob of the wrong kind is a JS error here, not a shader error.
function assignLines(lhs, types, fields){
    const keys = Object.keys(types).filter(k => fields[k] !== undefined);
    const w = Math.max(...keys.map(k => `${lhs}.${k}`.length));
    const text = (k) => (fields[k] && fields[k].__knob)
        ? knobFor(types[k], fields[k], `material field ${k}`)
        : valueText(fields[k]);
    return keys.map(k => `    ${pad(`${lhs}.${k}`, w)} = ${text(k)};`).join('\n');
}

//a bundle emitted as one material function body: defaultMaterial() + the
//assignments. `interiorFrom` is the medium_ call for a real interior, null
//for a surface material (whose stray interior fields — plastic's ior — are
//assigned inline: they shape the Fresnel, but the far side stays open air).
//localPoint gives `q` its value, but only when a field expression reads it — a
//bundle field may be a glsl`` expression of the local point (the foam gradient),
//exactly as an interior IOR may be (the curved-media field).
function bundleCore(m, interiorFrom){
    const stamp = m.name ? `      //${m.name}` : '';
    const lines = [`    Material m = defaultMaterial();${stamp}`];
    if(interiorFrom) lines.push(`    m.interior = ${interiorFrom};`);
    if(Object.keys(m.surf).length) lines.push(assignLines('m.surf', SURF_TYPES, m.surf));
    if(!interiorFrom && Object.keys(m.interior).length) lines.push(assignLines('m.interior', MEDIUM_TYPES, m.interior));
    lines.push('    return m;');
    return lines.join('\n');
}

//a choose() as statements: an if-chain, each branch one ordinary bundle body
//(its interior fields, if any, written in the branch), the last material
//falling through.
function choiceCore(x, name){
    if(isChoice(x)){
        const branches = x.cases.map(c =>
            `    if(${resolveGlsl(c.cond)}){\n${indent(choiceCore(c.mat, name), 4)}\n    }`);
        return [...branches, choiceCore(x.otherwise, name)].join('\n');
    }
    if(matIsMedium(x)){
        throw new Error(`scenegen: '${name}': a choose() branch${x.name ? ` (${x.name})` : ''} has an ior that `
            + `varies with position — a curved-light medium cannot be one branch of a choice`);
    }
    return bundleCore(x, null);
}

//what an emitted material or medium body needs declared above it: q, when the
//text reads it, and any of the shape's data outputs it names (faceData,
//cellData, ...) — each injected with the object's own consts baked in
//(docs/shape-data.md). The data call reads q, so q comes with it.
function localsFor(text, r){
    const data = (r.dataOutputs ?? []).filter(d => new RegExp(`\\b${d.inject}\\b`).test(text));
    const qL   = (/\bq\b/.test(text) || data.length) ? `    vec3 q = ${r.localPoint};\n` : '';
    return qL + data.map(d => `    ${d.type} ${d.inject} = ${d.call};\n`).join('');
}

//an interior read off the material function itself: for a material whose
//body the emitter cannot split into Surface and Medium halves (a choice, a
//hand-written body). medium_ then cannot disagree with material_.
const mediumFromMaterial = (medName, matName) =>
    `Medium ${medName}(vec3 p){\n    Vector n = Vector(p, vec3(0.0));\n    return ${matName}(p, n).interior;\n}`;

//one face of a sheet, as the statements that return its Material. A face is
//a material like any other — a bundle, a choose(), or a hand-written body —
//with one rule of its own: a sheet has no interior, so a bundle that sets one
//is refused. (A hand-written body cannot be read; an interior it sets is
//simply never consulted.)
function faceBody(x, r, which){
    if(isMat(x) || isChoice(x)){
        if(choiceLeaves(x).some(m => matKind(m) !== 'surface')){
            throw new Error(`scenegen: sheet '${r.name}' ${which}: a sheet face has no interior — `
                + `use a surface material`);
        }
        const body = isMat(x) ? bundleCore(x, null) : choiceCore(x, r.name);
        return localsFor(body, r) + body;
    }
    const body = bodyText(x);
    return localsFor(body, r) + indent(body, 4);
}

function materialFns(r){
    const matName = `material_${r.name}`;
    const medName = `medium_${r.name}`;
    const comment = r.comment ? commentLines(r.comment) + '\n' : '';

    //a sheet: two faces, one infinitely thin surface. No interior, so medium_
    //is never consulted — the classifier uses the CONTAINING region's medium.
    if(r.sheet){
        return comment
             + `Material ${matName}(vec3 p, inout Vector n, bool front){\n`
             + `    if(front){\n${indent(faceBody(r.front, r, 'front'), 4)}\n    }\n`
             + `${faceBody(r.back, r, 'back')}\n}\n`
             + `Medium ${medName}(vec3 p){ return defaultMedium(); }`;
    }

    //a CHOICE between bundles: one function, an if-chain of bundle bodies
    if(isChoice(r.material)){
        const body = choiceCore(r.material, r.name);
        //the interior follows the choice: read it off the chosen material, so
        //medium_ can never disagree with material_ about which branch holds
        const hasInterior = choiceLeaves(r.material).some(m => Object.keys(m.interior).length > 0);
        const medFn = hasInterior
            ? mediumFromMaterial(medName, matName)
            : `Medium ${medName}(vec3 p){ return defaultMedium(); }`;
        return comment
             + `Material ${matName}(vec3 p, inout Vector n){\n${localsFor(body, r)}${body}\n}\n`
             + medFn;
    }

    //a BUNDLE: each value emitted exactly once, factored on the model's seam —
    //Medium fields in medium_, Surface fields in material_, which composes
    //m.interior = medium_<name>(p). (docs/generator.md §5)
    const m = r.material;
    if(isMat(m)){
        const kind = matKind(m);
        if(kind === 'surface'){
            const body = bundleCore(m, null);
            return comment
                 + `Material ${matName}(vec3 p, inout Vector n){\n${localsFor(body, r)}${body}\n}\n`
                 + `Medium   ${pad(medName, matName.length)}(vec3 p){ return defaultMedium(); }`;
        }
        //real interior: medium_ first (material_ calls it). Its fields may vary
        //with position (foam), so q is provided when an assignment reads it.
        const medAssign = assignLines('m', MEDIUM_TYPES, m.interior);
        const medFn = `Medium ${medName}(vec3 p){\n`
            + `    Medium m = defaultMedium();\n`
            + localsFor(medAssign, r)
            + medAssign + '\n'
            + `    return m;\n}`;
        const body = bundleCore(m, `${medName}(p)`);
        return comment + medFn + '\n'
             + `Material ${matName}(vec3 p, inout Vector n){\n${localsFor(body, r)}${body}\n}`;
    }

    //a HAND-WRITTEN body: the material function itself, the form every other
    //kind of material is generated into. In scope: p (world), q (local), n,
    //plus any shape-data output the body reads (<name>Data), supplied with the
    //object's consts baked in (docs/shape-data.md). Its interior is whatever
    //it sets on m.interior — medium_ reads it off this same function.
    const body  = bodyText(m);
    const matFn = `${comment}Material ${matName}(vec3 p, inout Vector n){\n${localsFor(body, r)}${indent(body, 4)}\n}`;

    return matFn + '\n' + mediumFromMaterial(medName, matName);
}

function materialsSection(regions){
    return sectionHeader('the materials\n'
        + ' material_ gives the Surface plus this object\'s own Medium; medium_ gives\n'
        + ' only the Medium, for when the object is merely the far side')
        + '\n\n' + regions.map(materialFns).join('\n\n');
}

//the ambient medium: open air (region ID_NONE) as a scattering medium. Emitted
//as one argless Medium that mediumOf returns for ID_NONE, so a ray in open air
//carries it as path.medium and ambientTransport (engine) reads it — no separate
//ambient vocabulary (docs/curved-light-scenegen.md sibling: the ID_NONE medium).
function ambientSection(ambient){
    return sectionHeader('the ambient medium — open air (ID_NONE) as a scattering medium')
        + '\n\n'
        + `Medium ambientMedium(){\n    Medium m = defaultMedium();\n`
        + assignLines('m', MEDIUM_TYPES, ambient) + '\n'
        + `    return m;\n}`;
}

function tracesSection(units){
    const traced = units.filter(u => u.traceDef);
    if(!traced.length) return null;
    return sectionHeader('the analytic intersections') + '\n\n'
        + traced.map(u => u.traceDef).join('\n\n');
}

function dispatchersSection(units, regions, scatters, airMedium){
    const idW  = Math.max(...regions.map(r => `ID_${r.NAME}`.length));
    const last = regions[regions.length - 1];
    const row  = (r, body) => `    if(id == ${pad(`ID_${r.NAME}`, idW)}){ return ${body}; }`;

    //the last region falls through as the bare else; mediumOf and insideOf
    //instead cover every id explicitly, with an ID_NONE default
    const chain = (call) =>
        regions.slice(0, -1).map(r => row(r, call(r))).join('\n') + `\n    return ${call(last)};`;

    const insideOf = scatters
        ? `bool insideOf(int id, vec3 p){\n`
          + regions.map(r => row(r, `inside_${r.name}(p)`)).join('\n')
          + `\n    return false;                //ID_NONE: open air\n}\n\n`
        : '';

    const sheets = regions.filter(r => r.sheet);
    const isSheetTxt = sheets.length
        ? `//sheets: two-sided surfaces with no interior, excluded from containment\n`
          + `bool isSheet(int id){ return ${sheets.map(s => `id == ID_${s.NAME}`).join(' || ')}; }`
        : `//no sheets in this scene: every object is a region with an interior\n`
          + `bool isSheet(int id){ return false; }`;

    return sectionHeader('the dispatchers') + '\n\n'
        + `void sdfAll(vec3 p){\n${units.map(u => u.sdfAllLine(idW)).join('\n')}\n}\n\n`
        + insideOf
        + `Vector normalOf(int id, vec3 p){\n${chain(r => `normal_${r.name}(p)`)}\n}\n\n`
        + isSheetTxt + '\n\n'
        + `Material materialOf(int id, vec3 p, inout Vector n, bool front){\n${chain(r => r.sheet ? `material_${r.name}(p, n, front)` : `material_${r.name}(p, n)`)}\n}\n\n`
        + `Medium mediumOf(int id, vec3 p){\n${regions.map(r => row(r, `medium_${r.name}(p)`)).join('\n')}\n    return ${airMedium};      //ID_NONE: open air\n}`;
}

//A container marched as part of the union would HIDE what is nested in it:
//inside the marble but outside the core, min(core, marble) is just the marble,
//so a ray walking the interior steps straight through the core's wall and the
//core is never hit. So the union marches the container's SHELL instead,
//max(container, -nested), which vanishes on both walls. (sdfAll keeps the exact
//per-object sdfs, so claiming and containment are unchanged.)
function carveNested(u, regions){
    const inner = regions.filter(x => x.nestedIn && u.regions.some(r => r.name === x.nestedIn));
    if(!inner.length) return u.marchedBlock;
    if(!u.marchCall){
        throw new Error(`scenegen: '${inner[0].nestedIn}' contains nested regions but is a group — `
            + `nesting inside a group is not supported yet`);
    }
    const shell = inner.reduce((acc, x) => `max(${acc}, -sdf_${x.name}(p))`, u.marchCall);
    return u.marchedBlock.replace(u.marchCall, shell);
}

//the sphere lights a diffuse bounce may aim at. The engine declares these two
//before the scene chunk (glsl/tracer/3Materials/aimLights.glsl).
function lightsSection(units){
    const lights = units.filter(u => u.light).map(u => u.light);
    const rows = lights.map((l, i) => (i < lights.length - 1)
        ? `    if(i == ${i}){ c = ${l.center}; r = ${l.radius}; return; }`
        : `    c = ${l.center}; r = ${l.radius};`);
    return sectionHeader('the lights — emissive spheres a diffuse bounce may aim at (aimLights.glsl)')
        + `\n\nint numLights(){ return ${lights.length}; }\n\n`
        + `void lightSphere(int i, out vec3 c, out float r){\n${lights.length ? rows.join('\n') : '    c = vec3(0.); r = 0.;'}\n}`;
}

function entrySection(units){
    const marched = units.filter(u => u.marchedBlock);
    const traced  = units.filter(u => u.traceDef);
    const regions = units.flatMap(u => u.regions);

    const sdfScene = marched.length
        ? `float sdf_Scene(Vector tv){\n    vec3 p = tv.pos;\n    float d = maxDist;\n\n`
          + marched.map(u => carveNested(u, regions)).join('\n\n') + `\n\n    return d;\n}`
        : `//nothing marches: every surface here has a closed-form intersection\n`
          + `float sdf_Scene(Vector tv){\n    return maxDist;\n}`;

    const traceScene = traced.length
        ? `float trace_Scene(Vector tv){\n    float d = maxDist;\n`
          + traced.map(u => `    d = min(d, trace_${u.name}(tv));`).join('\n')
          + `\n    return d;\n}`
        : `float trace_Scene(Vector tv){\n    return maxDist;\n}`;

    return sectionHeader('the entry points') + '\n\n'
        + `${sdfScene}\n\n${traceScene}`;
}


//-------------------------------------------------
// validation — every check over the assembled plan
//-------------------------------------------------

//every unit and region name is one entry in a single scene-wide namespace
//(an object IS its own region, so the shared name counts once). A collision
//would otherwise surface as a confusing duplicate-symbol shader error.
function validateNames(units, knobs, fields){
    const seen = new Map();     //UPPERCASE -> original, so case-collisions in ID_/const names are caught too
    for(const u of units){
        const names = [u.name, ...u.regions.map(r => r.name).filter(n => n !== u.name)];
        for(const n of names){
            const prev = seen.get(n.toUpperCase());
            if(prev !== undefined){
                throw new Error(`scenegen: the name '${n}' is used twice (as '${prev}' and '${n}') — `
                    + `every object, group, and region name must be unique in the scene`);
            }
            seen.set(n.toUpperCase(), n);
        }
    }

    //knobs and fields are the two BARE symbol families (uniforms, functions):
    //a shared name is one GLSL symbol declared twice
    const knobNames = new Set(knobs.map(k => k.name));
    for(const f of fields){
        if(knobNames.has(f.name)){
            throw new Error(`scenegen: '${f.name}' is both a knob and a field — one symbol, `
                + `two GLSL declarations; rename one`);
        }
    }
}

//a declared `uses:` must be USED: at least one name the file defines has to
//appear in the emitted body (authored code lands there resolved) or in some
//other included library file. Catches a stale uses: before it silently ships
//a dead include in every chunk. (A name mentioned only in a comment passes —
//the check is deliberately permissive, erring toward never blocking a scene.)
function validateUses(units, includes, bodyPool){
    for(const u of units){
        for(const entry of u.usesEntries){
            const names = [
                ...[...entry.src.matchAll(/(?:float|int|bool|void|vec[234]|mat[234]|T)\s+(\w+)\s*\(/g)].map(m => m[1]),
                ...[...entry.src.matchAll(/\bconst\s+\w+\s+(\w+)\s*=/g)].map(m => m[1]),
            ];
            const pool = bodyPool + includes.filter(e => e.stem !== entry.stem).map(e => e.src).join('\n');
            if(!names.some(n => new RegExp(`\\b${n}\\b`).test(pool))){
                throw new Error(`scenegen: '${u.name}' declares uses: [lib.${entry.stem}], but nothing references `
                    + `that file (looked for: ${names.join(', ')}) — remove the stale uses:`);
            }
        }
    }
}

//the names of every region that is a medium (interior IOR is a varying field),
//read off the description nodes before planning — object regions and group slots
function mediumNames(objects){
    const names = new Set();
    for(const node of objects){
        if(node.material && matIsMedium(node.material)) names.add(node.name);
        for(const [rn, spec] of Object.entries(node.regions ?? {})){
            if(spec.material && matIsMedium(spec.material)) names.add(rn);
        }
    }
    return names;
}

//nesting is declared, and declaration order is containment priority: a nested
//region must come BEFORE its container (inner to outer)
function validateNesting(regions){
    regions.forEach((r, i) => {
        if(!r.nestedIn) return;
        const container = regions.findIndex(x => x.name === r.nestedIn);
        if(container === -1){
            throw new Error(`scenegen: '${r.name}' is nestedIn '${r.nestedIn}', which does not exist`);
        }
        if(i > container){
            throw new Error(`scenegen: '${r.name}' is nestedIn '${r.nestedIn}' but declared after it — `
                + `objects are declared INNER TO OUTER`);
        }
    });
}


//-------------------------------------------------
// saved knob values
//-------------------------------------------------

//does a saved value have the shape its knob's type needs?
function valueFits(k, v){
    const nums = (n) => Array.isArray(v) && v.length === n && v.every(x => typeof x === 'number');
    switch(k.type){
        case 'bool':  return typeof v === 'boolean';
        case 'color': return nums(3);
        case 'vec2':  return nums(2);
        default:      return typeof v === 'number';      //float, int
    }
}

//each declared knob with its saved value, or the value it was declared with.
//Two kinds of leftover are warned about, not refused — a scene must keep
//running after a knob is renamed or retyped, but the tuned value it loses
//should not vanish silently: a saved value naming no knob, and one whose
//shape no longer fits its knob.
function mergeValues(knobs, settings){
    if(settings.params !== undefined){
        throw new Error('scenegen: settings.js has a `params` array — that was the old form, which repeated '
            + 'each knob\'s declaration. Saved values are now `values: {name: value}`; declarations live '
            + 'only in scene.js');
    }
    const saved = settings.values ?? {};
    const names = new Set(knobs.map(k => k.name));
    for(const name of Object.keys(saved)){
        if(!names.has(name)){
            console.warn(`scenegen: settings.js has a value for '${name}', but the scene declares no such knob `
                + `(renamed or removed?) — it is ignored, and the next Save to Scene drops it`);
        }
    }
    return knobs.map(({__knob, ...decl}) => {
        const v = saved[decl.name];
        if(v === undefined) return {...decl};
        if(!valueFits(decl, v)){
            console.warn(`scenegen: settings.js has ${JSON.stringify(v)} for the ${decl.type} knob '${decl.name}' `
                + `— wrong shape, so it starts at its declared value`);
            return {...decl};
        }
        return {...decl, value: Array.isArray(v) ? [...v] : v};
    });
}


//-------------------------------------------------
// emit
//-------------------------------------------------

export function emit(description, settings = {}){
    if(!description || !description.__scene){
        throw new Error('scenegen: emit() takes the default export of scene.js (a scene({...}))');
    }

    const knobs    = description.knobs  ?? [];
    const fields   = description.fields ?? [];

    //open air (region ID_NONE) may be given a scattering medium — that is all
    //"ambient fog" is. Validate its fields against the Medium model, exactly like
    //a material's interior.
    const ambient  = description.ambient ?? null;
    if(ambient){
        if(typeof ambient !== 'object' || Array.isArray(ambient) || !Object.keys(ambient).length){
            throw new Error('scenegen: ambient: must be a set of Medium fields (e.g. fog({mfp: 12}))');
        }
        for(const k of Object.keys(ambient)){
            if(!MEDIUM_FIELDS.includes(k)){
                throw new Error(`scenegen: ambient: no field '${k}' in the Medium model (have: ${MEDIUM_FIELDS.join(', ')})`);
            }
        }
    }

    //a MEDIUM is any region whose interior IOR is a position-varying field (a
    //bundle with a glsl`` ior). Its boundary is forced to march — odeMarch finds
    //the wall by an sdf_Scene sign change, never a trace — decided up front, before
    //planning, from the materials on the description nodes.
    const forceMarch = mediumNames(description.objects);
    const seenFns  = new Map();
    const units    = description.objects.map(node => planNode(node, forceMarch, seenFns));
    const regions  = units.flatMap(u => u.regions);
    const scatters = regions.some(r => r.scatters);
    validateNames(units, knobs, fields);
    validateNesting(regions);

    //resolve each medium region's field ONCE into indexField_<name>(q), and point
    //its own interior IOR at that same function (the dynamic wall) — one source for
    //odeMarch and Snell. Mutates the fresh region record, not the description.
    const media = regions.filter(r => matIsMedium(r.material));
    for(const r of media){
        if(r.sheet) throw new Error(`scenegen: '${r.name}' is a sheet with a varying IOR — a sheet has no interior; a medium needs a solid region`);
        r.fieldBody = resolveGlsl(r.material.interior.ior);
        r.material  = {...r.material, interior: {...r.material.interior,
            ior: {__expr: true, text: `indexField_${r.name}(${r.localPoint})`}}};
    }

    //library includes, inlined (the chunk is a runtime string, so no #include):
    //a unit needs its shape's file, plus anything its authored code `uses:`.
    //
    //VOCABULARY IS SKIPPED: primitives/ and ops/ are already compiled into every
    //shader by glsl/shapes/_vocabulary.glsl, so inlining them here would be a
    //duplicate definition. lib.sphere still works — the entry supplies the
    //signature, the shader already has the body (docs/shape-library.md §1).
    const includes = [];
    const seen = new Set();
    for(const u of units){
        for(const entry of [...u.usesEntries, ...(u.entry ? [u.entry] : [])]){
            if(entry.vocabulary || seen.has(entry.stem)) continue;
            seen.add(entry.stem);
            includes.push(entry);
        }
    }

    //---- the chunk ------------------------------------------------------
    const sections = [];

    //scene-level authored GLSL blocks, verbatim
    for(const block of description.glsl ?? []){
        sections.push(bodyText(block));
    }

    sections.push(idsSection(regions));
    sections.push(constsSection(units));
    if(fields.length) sections.push(fieldsSection(fields));
    if(media.length)  sections.push(mediumSection(media));
    sections.push(sdfsSection(units));
    if(scatters) sections.push(insideSection(regions));
    const bounds = boundsSection(units);
    if(bounds) sections.push(bounds);
    sections.push(normalsSection(regions));
    sections.push(materialsSection(regions));
    if(ambient) sections.push(ambientSection(ambient));
    const traces = tracesSection(units);
    if(traces) sections.push(traces);
    sections.push(dispatchersSection(units, regions, scatters, ambient ? 'ambientMedium()' : 'defaultMedium()'));
    sections.push(entrySection(units));
    sections.push(lightsSection(units));

    validateUses(units, includes, sections.join('\n'));

    const parts = [
        `//=====================================================================\n`
      + `// generated by scenegen from src/scene.js — do not edit by hand\n`
      + `//=====================================================================`,
        ...includes.map(e => `//--- library: ${e.file} ---\n` + e.src.trimEnd()),
        ...sections,
    ];
    const chunk = parts.join('\n\n\n') + '\n';

    //---- settings merge -------------------------------------------------
    //a knob is DECLARED in scene.js (name, label, range, and the value it
    //starts at) and its saved value lives in settings.js as values[name] —
    //the snapshot Save to Scene writes, one entry per knob. A knob with no
    //saved value starts at its declared one. `params` is the merged list the
    //engine reads: every declaration, carrying its current value.
    const params = mergeValues(knobs, settings);

    const defines = [...new Set([
        ...(settings.defines ?? []),
        ...(scatters ? ['SCENE_SUBSURFACE'] : []),
        ...(media.length ? ['SCENE_HAS_MEDIA'] : []),      //stands the engine isMedium/indexFieldOf defaults down
        ...(ambient ? ['SCENE_AMBIENT_MEDIUM'] : []),      //compiles ambientTransport in (derived, not hand-#defined)
    ])];

    //`authored` keeps the settings exactly as the file gave them: Save to Scene
    //writes THAT back, never the derived defines/sky merged in below — a saved
    //SCENE_HAS_MEDIA outlives the medium it was derived from, and then the
    //shader stops compiling
    const outSettings = {...settings, params, authored: settings};
    if(defines.length) outSettings.defines = defines;
    if(description.sky !== undefined) outSettings.sky = description.sky;
    //marching overrides are scene identity, like sky: they belong to the
    //description, and buildTraceShader turns them into the generated block
    if(description.march !== undefined) outSettings.march = description.march;

    return {scene: chunk, settings: outSettings};
}
