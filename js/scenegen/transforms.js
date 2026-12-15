// A shape moves its geometry. A placed object moves its entire coordinate
// frame. The axis shortcuts use the same right-handed rotation in both cases.
import {vec, rotatePoint, smallestScale} from './glsl.js';
import {nameOK, fail} from './check.js';

export class Rotatable {
    rotateX(angle){ return this.rotate([1, 0, 0], angle); }
    rotateY(angle){ return this.rotate([0, 1, 0], angle); }
    rotateZ(angle){ return this.rotate([0, 0, 1], angle); }
}

// Retain the identity of the original through every placement. Reusing an
// object is intentional. Independently creating two solids named 'a' is a typo.
export class SceneObject extends Rotatable {
    constructor(parts){
        super();
        this.origin = Symbol();
        this.transforms = [];
        Object.assign(this, parts);
    }

    #moved(step){
        return new SceneObject({...this, transforms: [...this.transforms, step]});
    }

    translate(at){
        vec(at, '.translate()');
        return this.#moved({at});
    }

    rotate(axis, angle){
        rotatePoint('p', axis, angle);
        return this.#moved({axis, angle});
    }

    scale(scale){
        smallestScale(scale, '.scale()');
        return this.#moved({scale});
    }
}

export function checkObjects(where, objects){
    if(!Array.isArray(objects) || !objects.length || !objects.every(o => o instanceof SceneObject)){
        fail(`${where}: objects is a list of solid(...), surface(...) or group(...) entries, with at least one. Put traced entries in lights or environment.`);
    }
}

export function group(name, objects){
    nameOK('group', name);
    checkObjects(`group '${name}'`, objects);
    return new SceneObject({__node: 'group', name, objects: [...objects]});
}

// Flatten only for emission. Groups have no distance, material or ID of
// their own. Each occurrence supplies a name scope and an outer transform.
export function expandObjects(objects){
    const flat = [];
    const used = new Set();
    const names = (node, name) => [name, ...(node.shape?.regions ?? []).map(r => name + '_' + r)];
    function reserve(node, name){
        for(const n of names(node, name)) used.add(n.toUpperCase());
    }
    // Protect explicit root names and their regions from generated names.
    for(const node of objects){
        if(node.__node !== 'group') reserve(node, node.name);
    }

    function visit(entries, prefix, outer, parent){
        const seen = new Map();
        const local = new Map();
        const instances = entries.map(node => {
            const key = node.name.toUpperCase();
            const first = seen.get(key);
            if(first && first.name !== node.name){
                fail(`'${first.name}' and '${node.name}' differ only by case. Give them different names.`);
            }
            if(first && first.origin !== node.origin){
                fail(`'${node.name}' is the name of 2 objects. Every object needs its own name.`);
            }
            seen.set(key, node);
            const base = prefix + node.name;
            let name = base;
            if(prefix || first || node.__node === 'group'){
                for(let i = 2; names(node, name).some(n => used.has(n.toUpperCase())); i++){
                    name = base + '_' + i;
                }
                reserve(node, name);
            }
            if(node.__node !== 'group'){
                for(const alias of names(node, node.name)){
                    const scoped = name + alias.slice(node.name.length);
                    local.set(alias, local.has(alias) ? null : scoped);
                }
            }
            return {node, name};
        });

        // A child may precede its enclosing solid. Resolve references only
        // once all siblings and multi-region names are known.
        function resolve(key){
            if(!local.has(key)) return parent(key);
            const name = local.get(key);
            if(!name) fail(`nestedIn '${key}' is ambiguous. Group each child with its enclosing solid before making copies.`);
            return name;
        }
        for(const {node, name} of instances){
            const transforms = [...node.transforms, ...outer];
            if(node.__node === 'group'){
                visit(node.objects, name + '_', transforms, resolve);
            }else{
                flat.push({...node, name, transforms, nestedIn: node.nestedIn && resolve(node.nestedIn)});
            }
        }
    }
    visit(objects, '', [], key => fail(`nestedIn '${key}': no object of that name in this group or its parents.`));
    return flat;
}
