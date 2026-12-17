// Assemble the tracer and display shaders for one scene, with their uniforms.

import {Vector3} from '../math/index.js';
import {toLinear} from '../denoise/images.js';
import {knobUniformDecls, knobUniforms} from './knobs.js';
import tracerSource from '../../glsl/tracer/tracer.glsl';
import {View, Quantity} from '../views.js';
import displaySource from '../../glsl/display/display.glsl';

// Scene authors specify sky colors in sRGB. Convert those two literals
// once so interpolation and illumination both happen in linear light.
function skyColor(rgb){
    if(!Array.isArray(rgb) || rgb.length !== 3 || !rgb.every(Number.isFinite)){
        throw new Error('Sky colors need three RGB components');
    }
    return new Vector3(...rgb.map(c => toLinear(Math.min(1, Math.max(0, c)))));
}

export function skyUniforms(sky = {type: 'solid', color: [0.05, 0.05, 0.07]}){
    if(sky?.type === 'solid'){
        const color = skyColor(sky.color);
        return {skyTop: color, skyBottom: color};
    }
    if(sky?.type === 'gradient'){
        return {skyTop: skyColor(sky.top), skyBottom: skyColor(sky.bottom)};
    }
    throw new Error("Scene sky must be {type: 'solid', color} or {type: 'gradient', top, bottom}");
}

// The marching numbers a scene may set with `march: {...}` in its scene.js,
// written as GLSL constants. The values derived from them are in
// glsl/tracer/constants.glsl. See docs/marching.md.
const MARCH_DEFAULTS = {epsilon: 0.001, normalEpsilon: 0.0002, maxDist: 100, maxSteps: 2000};

function marchBlock({interior = 'endpoint', ...march} = {}){
    if(interior !== 'endpoint' && interior !== 'march'){
        throw new Error("scene march: 'interior' must be 'endpoint' or 'march'");
    }
    const known = Object.keys(MARCH_DEFAULTS);
    for(const k of Object.keys(march)){
        if(!known.includes(k)){
            throw new Error(`scene march: unknown key '${k}' (have: ${known.join(', ')}, interior)`);
        }
        const value = march[k];
        if(k === 'maxSteps'){
            if(!Number.isInteger(value) || value < 1 || value > 2147483647){
                throw new Error(`scene march: 'maxSteps' must be a positive 32-bit integer, got ${value}`);
            }
        }else{
            const f = Number.isFinite(value) ? Math.fround(value) : NaN;
            if(!Number.isFinite(f) || f <= 0){
                throw new Error(`scene march: '${k}' must be a positive finite float, got ${value}`);
            }
        }
    }
    const m = {...MARCH_DEFAULTS, ...march};
    // An exponent already makes a literal a float.
    const f = x => /[.e]/.test(String(x)) ? String(x) : `${x}.0`;

    return `//--- marching: the numbers a scene may set ---\n`
        + (interior === 'march' ? '#define MARCH_INTERIOR\n' : '')
        + `const float EPSILON       = ${f(m.epsilon)};\n`
        + `const float NORMAL_EPS    = ${f(m.normalEpsilon)};\n`
        + `const float maxDist       = ${f(m.maxDist)};\n`
        + `const int   maxMarchSteps = ${m.maxSteps};\n\n`;
}

// Put `text` where the shader has the line `#pragma <name>`.
function fillIn(shader, name, text){
    const line = `#pragma ${name}`;
    if(shader.split(line).length !== 2){
        throw new Error(`buildShaders: shader must have exactly one '${line}' line`);
    }
    return shader.replace(line, () => text);
}

// Give GLSL the same names we use in the panel.
function constants(prefix, entries){
    return Object.entries(entries).map(([name, value]) =>
        `const int ${prefix}_${name} = ${value.id ?? value};\n`
    ).join('');
}

// The passes share a camera and one set of controls. Display controls
// can change without restarting the path trace.
export default function buildShaders(scene, camera, knobs){
    const tracer = [], display = [];
    for(const group of Object.values(knobs)){
        for(const knob of group){
            if(knob.pass === 'display') display.push(knob);
            else tracer.push(knob);
        }
    }

    const uniforms = {
        facing: camera.facing,
        location: camera.position,
        ...skyUniforms(scene.sky),
        ...knobUniforms(tracer),
    };

    return {
        tracer: {shader: traceSource(scene, tracer), uniforms},
        display: {
            shader: fillIn(displaySource, 'generated', constants('SHOW', Quantity)),
            uniforms: knobUniforms(display),
        },
    };
}

function traceSource(scene, knobs){
    let generated = marchBlock(scene.march);
    generated += constants('VIEW', View);
    generated += '//--- generated uniforms (knobs) ---\n' + knobUniformDecls(knobs) + '\n';

    const source = fillIn(tracerSource, 'generated', generated);
    return fillIn(source, 'scene', '\n' + scene.glsl + '\n');
}
