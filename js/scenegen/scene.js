// Scene descriptions. The constructors check their arguments and collect
// the knobs and fields the scene uses. emit.js turns the result into GLSL.

import {materialOf} from './materials.js';
import {collect} from './declare.js';
import {fail, take, nameOK, REQUIRED} from './check.js';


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
