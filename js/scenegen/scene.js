// Scene descriptions. The constructors check their arguments and collect
// the knobs and fields the scene uses. emit.js turns the result into GLSL.

import {isGlsl, bodyText} from './glsl.js';
import {Profile} from './profiles.js';
import {Shape} from './shapes.js';
import {SceneObject, checkObjects} from './transforms.js';
import {isTraced} from './trace.js';
import {materialOf} from './materials.js';
import {collect} from './declare.js';
import {fail, take, nameOK, REQUIRED} from './check.js';


function checkShape(name, {shape, clip}){
    if(isTraced(shape)) fail(`'${name}': put traced entries directly in lights or environment. Use an SDF from lib for a subject.`);
    if(shape instanceof Profile) fail(`'${name}': give the 2D profile a third dimension with .revolve(), .extrude(halfDepth), .bend() or .twist()`);
    if(!(shape instanceof Shape)) fail(`'${name}': its shape is not a shape — use lib.<name>({...}) or variety(...), with or without methods applied`);
    if(clip !== null && (!(clip instanceof Shape) || !clip.dist || clip.regions)){
        fail(`'${name}': clip needs a shape with one region`);
    }
}

// One region of space. A shape with several regions (a glass and the liquid
// in it) takes materials: {glass: ..., liquid: ...} in place of material:, and
// its regions are named <object>_<region>.
export function solid(name, spec){
    nameOK('solid', name);
    const o = take(`solid '${name}'`, spec, {
        at: [0, 0, 0], rotate: null, scale: null,     // where it sits
        shape: REQUIRED, clip: null,
        material: null, materials: null,              // one of the two
        bound: null,                                  // a glsl`` expression of q, used in place of the shape's own
        nestedIn: null,                               // the name of the object this one is inside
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
    checkShape(name, o);
    const {regions} = o.shape;
    if(regions){
        if(o.materials !== null && (typeof o.materials !== 'object' || Array.isArray(o.materials))){
            fail(`${where}: materials is {region: material, ...}`);
        }
        const given = Object.keys(o.materials ?? {});
        if(given.length !== regions.length || regions.some(r => !given.includes(r))){
            fail(`${where}: its shape has the regions ${regions.join(', ')}, so it needs materials: {${regions.join(', ')}}`
               + (given.length ? `, not {${given.join(', ')}}` : ''));
        }
        if(o.nestedIn) fail(`${where}: nestedIn is not available for an object with several regions`);
        o.materials = Object.fromEntries(Object.entries(o.materials).map(([r, m]) => [r, materialOf(`${where}: materials.${r}`, m)]));
    }else{
        if(o.material === null) fail(`${where}: needs a material:` + (o.materials ? ' (materials: is for a shape with several regions)' : ''));
        o.material = materialOf(`${where}: material`, o.material);
    }
    const {rotate, scale, ...parts} = o;
    return new SceneObject({__node: 'solid', name, ...parts, initial: {rotate, scale}});
}

// A surface with two faces and no inside.
export function surface(name, spec){
    nameOK('surface', name);
    const o = take(`surface '${name}'`, spec, {
        at: [0, 0, 0], rotate: null, scale: null,
        shape: REQUIRED, clip: null, keep: null, front: REQUIRED, back: REQUIRED,
        bound: null, comment: null,
    });
    checkShape(name, o);
    if(o.keep !== null && (!isGlsl(o.keep) || /[;{}]/.test(bodyText(o.keep)))){
        fail(`surface '${name}': keep needs one boolean glsl expression`);
    }
    if(o.shape.regions) fail(`surface '${name}': a surface cannot have a shape with several regions`);
    const front = materialOf(`surface '${name}': front`, o.front), back = materialOf(`surface '${name}': back`, o.back);
    // A surface has no inside: either side of it is whatever it sits in.
    for(const [face, m] of [['front', front], ['back', back]]){
        if(m.hasMedium) fail(`surface '${name}': ${face} sets the inside of its material (ior, absorb, meanFreePath, ...), and a surface has no inside. Give it a material with no interior, or make this a solid().`);
    }
    const {rotate, scale, ...parts} = o;
    return new SceneObject({__node: 'surface', name, ...parts, front, back, initial: {rotate, scale}});
}

// Presets group traced entries and an optional sky. Resolve them once,
// before collecting controls or emitting any GLSL.
function unpackEnvironment(description){
    const list = x => x == null ? [] : Array.isArray(x) ? x : [x];
    const backdrop = [];
    const lights = [...list(description.lights)];
    let sky;
    for(const entry of list(description.environment)){
        if(!entry || !Object.hasOwn(entry, 'environment')){
            backdrop.push(entry);
            continue;
        }
        const preset = take('scene environment', entry, {
            environment: REQUIRED, lights: [], sky: undefined,
        });
        backdrop.push(...list(preset.environment));
        lights.push(...list(preset.lights));
        if(preset.sky !== undefined){
            if(sky !== undefined) fail('scene: two environments supply a sky. Choose one.');
            sky = preset.sky;
        }
    }
    for(const [role, entries] of [['lights', lights], ['environment', backdrop]]){
        if(!entries.every(isTraced)){
            const example = role === 'lights' ? 'sphereLight()' : 'studio()';
            fail(`scene: ${role} takes traced entries. Use a preset such as ${example} and put solid() and surface() in objects.`);
        }
    }
    description.environment = backdrop;
    description.lights = lights;
    description.sky ??= sky;
}

export function scene(spec){
    const description = take('scene', spec, {
        objects: REQUIRED,
        lights: [],                           // optional: one entry or a list of entries
        environment: [],                      // optional: one entry or a list (room, floor, backdrop, ...)
        sky: undefined, march: undefined,     // passed on to the harness as they are
        glsl: [],                             // the scene's own helper GLSL
        ambient: null,                        // fog: the medium of the open air
    });
    checkObjects('scene', description.objects);
    unpackEnvironment(description);
    if(!Array.isArray(description.glsl)) fail('scene: glsl needs a list of helper functions. Wrap the GLSL in [ ].');
    return {__scene: true, ...description, ...collect(description)};
}
