// A recipe binds a GLSL color function to a set of defaults.
// A pattern supplies individual channels. A finish puts them on a material.
import {colorField, inputs as dependencies} from '../scenegen/declare.js';
import {checkProperty} from '../scenegen/materials.js';
import {definitions} from '../scenegen/readGLSL.js';
import {glsl, isGlsl, lit, scalar, take, fail, REQUIRED} from '../scenegen/index.js';
import {gloss, metal, metals} from './materials.js';

const sources = import.meta.glob('../../glsl/library/materials/*.glsl',
    {query: '?raw', import: 'default', eager: true});

// Parenthesize compound GLSL supplied by the scene. Literals and uniforms
// are already single operands.
function operand(value){
    return isGlsl(value) && !/^\w+(\.\w+)*$/.test(lit(null, value)) ? glsl`(${value})` : value;
}

function position({point, scale, offset}){
    lit('vec3', point);
    lit('vec3', offset);
    if((typeof scale === 'number' && scale <= 0) || (scale?.__knob && (scale.min <= 0 || scale.value <= 0))){
        fail('Pattern scale must be positive throughout its range');
    }
    const centered = Array.isArray(offset) && offset.every(x => x === 0);
    if(centered && scale === 1) return point;
    const p = centered ? point : glsl`${operand(point)} - ${operand(offset)}`;
    const cut = scale === 1 ? p : glsl`${operand(p)} / ${operand(scalar(scale))}`;
    return {...cut, local: 'patternPoint', type: 'vec3'};
}

// A height channel, when present, samples the same cut as the pigment.
function pattern(source, defaults, relief, local){
    const field = colorField(source, {local});
    const where = local ? field.name : `patterns.${field.name.replace(/Color$/, '')}()`;
    const inputs = {point: glsl`q`, scale: 1, offset: [0,0,0], pigment: [1,1,1]};
    for(const {name} of field.parameters){
        if(name in inputs || ['gloss', 'roughness', 'bump', 'textured'].includes(name)){
            fail(`${where}: '${name}' is already a finish option`);
        }
        inputs[name] = REQUIRED;
    }
    for(const [key, value] of Object.entries(defaults)){
        if(!Object.hasOwn(inputs, key)) fail(`${where}: unknown recipe default '${key}'`);
        if(value !== undefined) inputs[key] = value;
    }
    let heightFunction;
    if(relief){
        const height = definitions(field.body ?? source).find(f => f.name === relief.height);
        const types = ['vec3', ...field.parameters.map(p => p.type)];
        const args = height?.args.map(arg => arg.split(' ')[0]);
        if(height?.type !== 'float' || args.join() !== types.join()){
            fail(`${where}: ${relief.height} must return float and take the same arguments as ${field.name}`);
        }
        heightFunction = glsl([relief.height]);
        // A .with() edit may leave only relief using the local shader file.
        if(local) heightFunction[dependencies] = [field];
    }

    return function sample(cut){
        const values = take(where, cut, inputs);
        const {pigment} = values;
        lit('vec3', pigment);
        const point = position(values);
        let args = point;
        for(const {type, name} of field.parameters){
            const value = values[name];
            if(type === 'vec3') lit(type, value);
            args = glsl`${args}, ${type === 'float' ? scalar(value) : value}`;
        }

        const paint = glsl`${field}(${args})`;
        const white = Array.isArray(pigment) && pigment.every(x => x === 1);
        const color = white ? paint : glsl`${paint} * ${operand(pigment)}`;
        const channels = {...color, color, point, name: field.name};
        if(!relief) return channels;

        const height = glsl`${heightFunction}(${args})`;
        channels.height = {...height, local: 'relief', type: 'float'};
        channels.grain = glsl`smoothstep(0.01, 0.21, ${channels.height})`;
        channels.roughness = (base = relief.roughness) => {
            checkProperty('roughness', 'float', base);
            return glsl`min(1.0, ${operand(scalar(base))} + ${relief.variation} * ${channels.grain})`;
        };
        if(relief.darken) channels.texturedColor = glsl`${color} * (1.0 - ${relief.darken} * ${channels.height})`;
        return channels;
    };
}

function finish(sample, defaults, spec = {}){
    if(!spec || typeof spec !== 'object' || Array.isArray(spec) || spec.__knob){
        fail('Expected a material options object');
    }
    const {gloss: shine = defaults.gloss, roughness = defaults.roughness,
           textured = false, bump, ...cut} = spec;
    const pat = sample(cut);
    if(typeof textured !== 'boolean' || (textured && !pat.height)){
        fail(`${pat.name}: textured needs a boolean and a built-in height pattern`);
    }
    const useHeight = bump !== 0 && (typeof bump === 'number' || bump?.__knob || isGlsl(bump));
    if(useHeight && !pat.height) fail(`${pat.name}: supply bump as {pattern, depth}`);

    const material = gloss({
        name: pat.name,
        diffuse: textured ? pat.texturedColor ?? pat.color : pat.color,
        gloss: shine,
        roughness: textured ? pat.roughness(roughness) : roughness,
        bump: useHeight ? {pattern: pat.height, depth: bump} : bump,
    });
    return {material, channels: pat, roughness};
}

// A scene can supply a color function alone or give it a reusable finish.
export function proceduralColor(source, cut){
    return pattern(source, {}, null, true)(cut).color;
}

export function recipe(source, defaults = {}, relief){
    return makeRecipe(source, defaults, relief, true);
}

function makeRecipe(source, defaults, relief, local){
    const {gloss = 0.06, roughness = 0.22, ...cut} = defaults;
    const texture = relief && take('recipe() relief', relief, {height: REQUIRED, variation: 0, darken: 0});
    if(texture){
        texture.variation = operand(scalar(texture.variation));
        texture.darken = operand(scalar(texture.darken));
    }
    const sample = pattern(source, cut, texture && {...texture, roughness}, local);
    const preset = options => finish(sample, {gloss, roughness}, options).material;
    preset.pattern = sample;
    return preset;
}

export const patterns = {};

function library(name, defaults, relief){
    const source = sources[`../../glsl/library/materials/${name}.glsl`];
    const preset = makeRecipe(source, defaults, relief, false);
    patterns[name] = preset.pattern;
    return preset;
}

export const walnut = library('walnut',
    {ringsPerUnit: 11, figure: 0.75, gloss: 0.055, roughness: 0.30},
    {height: 'walnutHeight', variation: 0.20, darken: 0.42});
export const maple = library('maple',
    {ringsPerUnit: 16, figure: 0.7, gloss: 0.055, roughness: 0.27},
    {height: 'mapleHeight', variation: 0.20, darken: 0.42});
export const oak = library('oak', {ringsPerUnit: 9, rays: 0.8, gloss: 0.06, roughness: 0.30});
export const burl = library('burl', {ringsPerUnit: 12, figure: 0.85, gloss: 0.06, roughness: 0.17});

export const marble = library('marble', {width: 0.035, folding: 0.55, gloss: 0.075, roughness: 0.14});
export const concrete = library('concrete', {pores: 0.2, aggregate: 0.32, gloss: 0.018, roughness: 0.68});
export const granite = library('granite',
    {grains: 14, mica: 0.25, gloss: 0.06, roughness: 0.24},
    {height: 'graniteHeight', variation: 0.23});
export const slate = library('slate',
    {contrast: 1, layers: 18, gloss: 0.018, roughness: 0.52},
    {height: 'slateHeight', variation: 0.24});
export const agate = library('agate',
    {bands: 12, distortion: 0.32, gloss: 0.09, roughness: 0.105},
    {height: 'agateHeight', variation: 0.075});

export const celadon = library('celadon', {cells: 5.5, crackle: 0.72, gloss: 0.085, roughness: 0.105});
export const stoneware = library('stoneware', {grains: 16, iron: 0.26, gloss: 0.045, roughness: 0.38});

// Only pyrite uses the fleck size. Its mask follows the same cut as the stone.
const lapisDefaults = {gloss: 0.06, roughness: 0.12};
const blue = pattern(sources['../../glsl/library/materials/lapis.glsl'], {calcite: 0.055},
    {height: 'lapisHeight', variation: 0.18, roughness: lapisDefaults.roughness}, false);

patterns.lapis = function({flecks = 1.35, ...cut} = {}){
    const stone = blue(cut);
    return {...stone, pyrite: glsl`lapisPyrite(${stone.point}, ${scalar(flecks)})`};
};

export function lapis(options){
    const {material, channels, roughness} = finish(patterns.lapis, lapisDefaults, options);
    return material.where(channels.pyrite, metal({specular: metals.gold, roughness}));
}
lapis.pattern = patterns.lapis;
