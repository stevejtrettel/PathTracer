// Finished materials, composed from the same patterns and presets a scene uses.
import {isGlsl, fail} from '../scenegen/index.js';
import {gloss, metal, metals} from './materials.js';
import {patterns, localPattern} from './materialPatterns.js';

export {patterns};

// Keep the flat scene syntax. The pattern validates its own controls.
function split(options = {}, defaults){
    if(!options || typeof options !== 'object' || Array.isArray(options) || options.__knob){
        fail('Expected a material options object');
    }
    const {gloss = defaults.gloss, roughness = defaults.roughness, bump, ...cut} = options;
    return {cut, finish: {gloss, roughness, bump}};
}

// A depth selects the textured finish. An explicit {pattern, depth}
// supplies independent relief and leaves the pigment and polish alone.
function polished(pattern, finish){
    const {name, color, height, baseRoughness} = pattern;
    const {gloss: shine, roughness = baseRoughness, bump} = finish;
    const useGrain = bump !== 0 && (typeof bump === 'number' || bump?.__knob || isGlsl(bump));

    if(!useGrain) return gloss({name, diffuse: color, gloss: shine, roughness, bump});
    if(!height) fail(`${name}: no built-in bump pattern. Supply bump: {pattern, depth}.`);
    return gloss({
        name,
        diffuse: pattern.texturedColor ?? color,
        gloss: shine,
        roughness: pattern.roughness(roughness),
        bump: {pattern: height, depth: bump},
    });
}

function finishFrom(pattern, options, defaults){
    const {cut, finish} = split(options, defaults);
    return polished(pattern(cut), finish);
}

// Wood
export function walnut(options){
    return finishFrom(patterns.walnut, options, {gloss: 0.055});
}

export function maple(options){
    return finishFrom(patterns.maple, options, {gloss: 0.055});
}

export function oak(options){
    return finishFrom(patterns.oak, options, {gloss: 0.06, roughness: 0.30});
}

export function burl(options){
    return finishFrom(patterns.burl, options, {gloss: 0.06, roughness: 0.17});
}

// Stone
export function marble(options){
    return finishFrom(patterns.marble, options, {gloss: 0.075, roughness: 0.14});
}

export function concrete(options){
    return finishFrom(patterns.concrete, options, {gloss: 0.018, roughness: 0.68});
}

export function granite(options){
    return finishFrom(patterns.granite, options, {gloss: 0.06});
}

export function slate(options){
    return finishFrom(patterns.slate, options, {gloss: 0.018});
}

export function agate(options){
    return finishFrom(patterns.agate, options, {gloss: 0.09});
}

export function lapis(options){
    const {cut, finish} = split(options, {gloss: 0.06});
    const stone = patterns.lapis(cut);
    const blue = polished(stone, finish);
    const pyrite = metal({
        specular: metals.gold,
        roughness: finish.roughness ?? stone.baseRoughness,
    });
    return blue.where(stone.pyrite, pyrite);
}

// Ceramics
export function celadon(options){
    return finishFrom(patterns.celadon, options, {gloss: 0.085, roughness: 0.105});
}

export function stoneware(options){
    return finishFrom(patterns.stoneware, options, {gloss: 0.045, roughness: 0.38});
}

// Scene-local color functions
export function procedural(source, options){
    const {cut, finish} = split(options, {gloss: 0.06, roughness: 0.22});
    return polished(localPattern(source, cut), finish);
}

export function proceduralMetal(source, options){
    const {cut, finish} = split(options, {gloss: 1, roughness: 0.22});
    const paint = localPattern(source, cut);
    return metal({name: paint.name, specular: paint.color, ...finish});
}
