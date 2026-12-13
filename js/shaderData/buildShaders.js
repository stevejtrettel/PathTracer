import {Vector3} from "../math/index.js";
import {knobUniformDecls, knobUniforms} from "./knobs.js";
import tracerSource from "../../glsl/tracer/tracer.glsl";
import accumulateSource from "../../glsl/accumulate/accumulate.glsl";
import displaySource from "../../glsl/display/display.glsl";


//the sky a ray sees when it leaves the scene, from scene.sky
//(default: a dark solid colour):
//  '/path.jpg'                                     image (shorthand)
//  { type:'image',    src:'/path.jpg' }            image
//  { type:'solid',    color:[r,g,b] }              flat color
//  { type:'gradient', top:[r,g,b], bottom:[r,g,b] } vertical gradient
const SKY_MODE = {image: 0, solid: 1, gradient: 2};

const srgbToLinear = (c) => {
    c = Math.min(1, Math.max(0, c));
    return c < 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

//only a description: PathTracer makes the actual texture later, once
//there is a WebGL context
export function buildSky(sky){
    if(sky === undefined) sky = {type: 'solid', color: [0.05, 0.05, 0.07]};
    if(typeof sky === 'string') sky = {type: 'image', src: sky};

    let mode = SKY_MODE[sky.type] ?? 0;

    let color1 = (sky.color ?? sky.top ?? [1,1,1]).map(srgbToLinear);       //solid / gradient top
    let color2 = (sky.bottom ?? sky.color ?? [1,1,1]).map(srgbToLinear);    //gradient bottom

    return {
        mode: mode,
        src:  (mode === 0) ? (sky.src ?? '/assets/office.jpg') : null,
        color1: new Vector3(color1[0], color1[1], color1[2]),
        color2: new Vector3(color2[0], color2[1], color2[2]),
    };
}


//---------------------------------------------------------------- marching
//the marching numbers a scene may set (`march: {...}` in its scene.js),
//as GLSL constants. everything worked out from them is in
//glsl/tracer/constants.glsl. see docs/marching.md
const MARCH_DEFAULTS = {epsilon: 0.001, normalEpsilon: 0.0002, maxDist: 100, maxSteps: 2000};

function marchBlock(march = {}){
    const known = Object.keys(MARCH_DEFAULTS);
    for(const k of Object.keys(march)){
        if(!known.includes(k)){
            throw new Error(`scene march: unknown key '${k}' (have: ${known.join(', ')})`);
        }
        if(typeof march[k] !== 'number' || !(march[k] > 0)){
            throw new Error(`scene march: '${k}' must be a positive number, got ${march[k]}`);
        }
    }
    const m = {...MARCH_DEFAULTS, ...march};
    //a whole number keeps its .0, so GLSL reads it as a float
    const f = (x) => Number.isInteger(x) ? `${x}.0` : String(x);

    return `//--- marching: the numbers a scene may set ---\n`
        + `const float EPSILON       = ${f(m.epsilon)};\n`
        + `const float NORMAL_EPS    = ${f(m.normalEpsilon)};\n`
        + `const float maxDist       = ${f(m.maxDist)};\n`
        + `const int   maxMarchSteps = ${m.maxSteps};\n\n`;
}


//put `text` where the tracer has the line `#pragma <name>` (glsl/tracer/tracer.glsl)
function fillIn(shader, name, text){
    const line = `#pragma ${name}`;
    if(shader.split(line).length !== 2){
        throw new Error(`buildShaders: tracer.glsl must have exactly one '${line}' line`);
    }
    return shader.replace(line, () => text);
}


//The passes share a camera and one set of controls. Display controls
//can change without restarting the path trace.
export default function buildShaders(scene, camera, knobs){
    const tracer = [], display = [];
    for(const group of Object.values(knobs)){
        for(const knob of group){
            if(knob.pass === 'display') display.push(knob);
            else tracer.push(knob);
        }
    }

    const sky = buildSky(scene.sky);
    const uniforms = {
        frameNumber: 0,
        facing: camera.facing,
        location: camera.position,
        sky: null,  //the texture needs a WebGL context
        skyMode: sky.mode,
        skyColor1: sky.color1,
        skyColor2: sky.color2,
        ...knobUniforms(tracer),
    };

    return {
        sky,
        tracer: {shader: traceSource(scene, tracer), uniforms},
        accumulate: {shader: accumulateSource, uniforms: {frameNumber: 0, accTex: null, newTex: null}},
        display: {shader: displaySource, uniforms: {accTex: null, ...knobUniforms(display)}},
    };
}

function traceSource(scene, knobs){
    let generated = '';
    if(scene.defines.length){
        generated += '//--- scene defines ---\n';
        for(const name of scene.defines) generated += `#define ${name}\n`;
        generated += '\n';
    }
    generated += marchBlock(scene.march);
    generated += '//--- generated uniforms (knobs) ---\n' + knobUniformDecls(knobs) + '\n';

    const source = fillIn(tracerSource, 'generated', generated);
    return fillIn(source, 'scene', '\n' + scene.glsl + '\n');
}
