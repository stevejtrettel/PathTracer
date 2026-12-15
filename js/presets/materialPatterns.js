import {colorField} from '../scenegen/declare.js';
import {glsl, lit, take, fail, REQUIRED} from '../scenegen/index.js';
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

// Bind a cut to a GLSL color function. Each channel is a separate
// expression, so only channels used in the scene contribute calls and knobs.
function pattern(source, defaults = {}, {local = false, height, base, variation, darken, channels} = {}){
    const field = colorField(source, {local});
    const inputs = {point: glsl`q`, scale: 1, offset: [0,0,0], tint: [1,1,1]};
    for(const {name} of field.parameters){
        if(name in inputs || ['gloss', 'roughness', 'bump'].includes(name)){
            fail(`procedural(): '${name}' is already a finish option`);
        }
        inputs[name] = REQUIRED;
    }
    const spec = {...inputs, ...defaults};
    const where = local ? field.name : `patterns.${field.name.replace(/Color$/, '')}()`;

    return function sample(options){
        const values = take(where, options, spec);
        const {point, scale, offset, tint} = values;
        lit('vec3', tint);
        const position = localPoint(point, offset, scale);
        let args = position;
        for(const {type,name} of field.parameters){
            const value = values[name];
            if(type === 'vec3') lit(type, value);
            args = glsl`${args}, ${type === 'float' ? scalar(value) : value}`;
        }

        // The pattern itself is the RGB shorthand. Its .color is the same
        // expression without the other channels attached.
        const color = glsl`${field}(${args}) * (${tint})`;
        const result = {...color, color, name: field.name};
        if(height){
            const h = glsl`${glsl([height])}(${args})`;
            const mask = glsl`smoothstep(0.01, 0.21, ${h})`;
            result.height = h;
            result.grain = mask;
            result.baseRoughness = base;
            result.roughness = (start = base) =>
                glsl`min(1.0, (${scalar(start)}) + ${variation} * ${mask})`;
            if(darken) result.texturedColor = glsl`${color} * (1.0 - ${darken} * ${h})`;
        }
        if(channels) Object.assign(result, channels(position, values));
        return result;
    };
}

// A scene-local RGB function travels with its expression into the shader.
export function localPattern(source, options){
    return pattern(source, {}, {local: true})(options);
}

export const patterns = {
    walnut: pattern(walnutSource, {ringsPerUnit: 11, figure: 0.75}, {
        height: 'walnutHeight', base: 0.30, variation: 0.20, darken: 0.42,
    }),
    maple: pattern(mapleSource, {ringsPerUnit: 16, figure: 0.7}, {
        height: 'mapleHeight', base: 0.27, variation: 0.20, darken: 0.42,
    }),
    oak: pattern(oakSource, {ringsPerUnit: 9, rays: 0.8}),
    burl: pattern(burlSource, {ringsPerUnit: 12, figure: 0.85}),

    marble: pattern(marbleSource, {width: 0.035, folding: 0.55}),
    concrete: pattern(concreteSource, {pores: 0.2, aggregate: 0.32}),
    granite: pattern(graniteSource, {grains: 14, mica: 0.25}, {
        height: 'graniteHeight', base: 0.24, variation: 0.23,
    }),
    slate: pattern(slateSource, {contrast: 1, layers: 18}, {
        height: 'slateHeight', base: 0.52, variation: 0.24,
    }),
    agate: pattern(agateSource, {bands: 12, distortion: 0.32}, {
        height: 'agateHeight', base: 0.105, variation: 0.075,
    }),
    lapis: pattern(lapisSource, {calcite: 0.055, flecks: 1.35}, {
        height: 'lapisHeight', base: 0.12, variation: 0.18,
        channels: (position, {flecks}) => ({
            pyrite: glsl`lapisPyrite(${position}, ${scalar(flecks)})`,
        }),
    }),

    celadon: pattern(celadonSource, {cells: 5.5, crackle: 0.72}),
    stoneware: pattern(stonewareSource, {grains: 16, iron: 0.26}),
};
