import {colorField} from '../scenegen/declare.js';
import {choose, glsl, lit, take, fail, REQUIRED} from '../scenegen/index.js';
import {gloss as coating, metal, metals} from './materials.js';
import lapisSource from '../../glsl/library/materials/lapis.glsl?raw';
import marbleSource from '../../glsl/library/materials/marble.glsl?raw';
import concreteSource from '../../glsl/library/materials/concrete.glsl?raw';
import agateSource from '../../glsl/library/materials/agate.glsl?raw';
import graniteSource from '../../glsl/library/materials/granite.glsl?raw';
import slateSource from '../../glsl/library/materials/slate.glsl?raw';
import walnutSource from '../../glsl/library/materials/walnut.glsl?raw';
import mapleSource from '../../glsl/library/materials/maple.glsl?raw';
import oakSource from '../../glsl/library/materials/oak.glsl?raw';
import burlSource from '../../glsl/library/materials/burl.glsl?raw';
import celadonSource from '../../glsl/library/materials/celadon.glsl?raw';
import stonewareSource from '../../glsl/library/materials/stoneware.glsl?raw';

// A recipe is one local RGB field. Keep the optical finish independent of
// the pattern so the same slice of a material can be honed or polished.

// A float or vec3 argument in the GLSL signature becomes a named JS option.
// Keep knob references in the expression so the scene collects them.
function scalar(value){
    lit('float',value);
    return value?.type === 'int' ? glsl`float(${value})` : value;
}

function positive(name, value){
    if((typeof value === 'number' && value <= 0) || (value?.__knob && value.min <= 0)){
        fail(`procedural(): ${name} must be positive throughout its range`);
    }
    return scalar(value);
}

function localPoint(point,offset,scale){
    lit('vec3',point);
    lit('vec3',offset);
    return glsl`((${point}) - (${offset})) / (${positive('scale',scale)})`;
}

function recipe(source, defaults = {}, {metallic = false, inclusions, local = false} = {}){
    const color = colorField(source);
    // A built-in recipe already has a definition in library.glsl.
    const fn = local ? color : glsl([color.name]);
    const common = {
        point: glsl`q`, scale: 1, offset: [0,0,0], tint: [1,1,1],
        gloss: metallic ? 1 : 0.06, roughness: 0.22,
    };
    for(const {name:key} of color.parameters){
        if(key in common) fail(`procedural(): '${key}' is already a finish option`);
        common[key] = REQUIRED;
    }
    const spec = {...common, ...defaults};
    return options => {
        const values = take(color.name, options, spec);
        const {point, scale, offset, tint, gloss, roughness} = values;
        lit('vec3',tint);
        const position = localPoint(point,offset,scale);
        let args = position;
        for(const {type,name} of color.parameters){
            const value = values[name];
            if(type === 'vec3') lit(type,value);
            args = glsl`${args}, ${type === 'float' ? scalar(value) : value}`;
        }
        const rgb = glsl`${fn}(${args}) * (${tint})`;
        const finish = {name: color.name, gloss, roughness};
        const base = metallic ? metal({...finish, specular: rgb}) : coating({...finish, diffuse: rgb});
        return inclusions ? inclusions(base, values, position) : base;
    };
}

// Import a scene's own GLSL with ?raw or pass a glsl tagged template.
export function procedural(source, options){
    return recipe(source, {}, {local: true})(options);
}

// The same RGB function can instead tint the reflected light.
export function proceduralMetal(source, options){
    return recipe(source, {}, {metallic: true, local: true})(options);
}

export const marble = recipe(marbleSource, {width: 0.035, folding: 0.55, gloss: 0.075, roughness: 0.14});
export const concrete = recipe(concreteSource, {pores: 0.2, aggregate: 0.32, gloss: 0.018, roughness: 0.68});
export const agate = recipe(agateSource, {bands: 12, distortion: 0.32, gloss: 0.09, roughness: 0.105});
export const granite = recipe(graniteSource, {grains: 14, mica: 0.25, roughness: 0.24});
export const slate = recipe(slateSource, {contrast: 1, layers: 18, gloss: 0.018, roughness: 0.52});
export const walnut = recipe(walnutSource, {ringsPerUnit: 11, figure: 0.75, gloss: 0.055, roughness: 0.30});
export const maple = recipe(mapleSource, {ringsPerUnit: 16, figure: 0.7, gloss: 0.055, roughness: 0.27});

// Match the inclusions to the host even when the cut or scale changes.
export const lapis = recipe(lapisSource, {calcite: 0.055, flecks: 1.35, roughness: 0.12}, {
    inclusions: (stone, {flecks, roughness}, position) => choose(
        [glsl`lapisPyrite(${position}, ${scalar(flecks)})`, metal({specular: metals.gold, roughness})],
        stone,
    ),
});

export const oak = recipe(oakSource, {ringsPerUnit: 9, rays: 0.8, roughness: 0.3});
export const burl = recipe(burlSource, {ringsPerUnit: 12, figure: 0.85, roughness: 0.17});

export const celadon = recipe(celadonSource, {cells: 5.5, crackle: 0.72, gloss: 0.085, roughness: 0.105});
export const stoneware = recipe(stonewareSource, {grains: 16, iron: 0.26, gloss: 0.045, roughness: 0.38});
