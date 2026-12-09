
//=============================================
// BUILD THE TRACE SHADER
// from a scene's generated code and its settings:
//   - the shader text: glsl/tracer/tracer.glsl with its two lines filled in
//   - the uniforms it starts with
//=============================================

import {Matrix3, Vector3} from "../math/index.js";

//the whole tracer, in order, with two lines left for us to fill in
import tracerSource from "../../glsl/tracer/tracer.glsl"

import {knobUniformDecls, knobUniforms, withValues} from "./knobs.js";
import {engineKnobs} from "./engineKnobs.js";


//the sky a ray sees when it leaves the scene, from settings.sky
//(default: a dark solid colour):
//  '/path.jpg'                                     image (shorthand)
//  { type:'image',    src:'/path.jpg' }            image
//  { type:'solid',    color:[r,g,b] }              flat color
//  { type:'gradient', top:[r,g,b], bottom:[r,g,b] } vertical gradient
const SKY_MODE = {image: 0, solid: 1, gradient: 2};

//only a description: PathTracer makes the actual texture later, once
//there is a WebGL context
function buildSky(sky){
    if(sky === undefined) sky = {type: 'solid', color: [0.05, 0.05, 0.07]};
    if(typeof sky === 'string') sky = {type: 'image', src: sky};

    let mode = SKY_MODE[sky.type] ?? 0;

    let color1 = sky.color ?? sky.top ?? [1,1,1];       //solid / gradient top
    let color2 = sky.bottom ?? sky.color ?? [1,1,1];    //gradient bottom

    return {
        mode: mode,
        src:  (mode === 0) ? (sky.src ?? '/assets/office.jpg') : null,
        color1: new Vector3(color1[0], color1[1], color1[2]),
        color2: new Vector3(color2[0], color2[1], color2[2]),
    };
}


//---------------------------------------------------------------- marching
//the three marching numbers a scene may set (`march: {...}` in its scene.js),
//as GLSL constants. everything worked out from them is in
//glsl/tracer/constants.glsl. see docs/marching.md
const MARCH_DEFAULTS = {epsilon: 0.001, maxDist: 100, maxSteps: 2000};

function marchBlock(march = {}){
    const known = ['epsilon', 'maxDist', 'maxSteps'];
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
        + `const float maxDist       = ${f(m.maxDist)};\n`
        + `const int   maxMarchSteps = ${m.maxSteps};\n\n`;
}


//put `text` where the tracer has the line `#pragma <name>` (glsl/tracer/tracer.glsl)
function fillIn(shader, name, text){
    const line = `#pragma ${name}`;
    if(shader.split(line).length !== 2){
        throw new Error(`buildTraceShader: tracer.glsl must have exactly one '${line}' line`);
    }
    return shader.replace(line, () => text);
}


//scene: the scene's generated GLSL (js/scenegen)
let buildTraceShader= function(scene, settings){

    let location = settings.location;
    let uiParams = settings.uiParams;
    let sky = buildSky(settings.sky);

    //every control is a knob: the engine's own (camera, render, scratch),
    //with this scene's values, plus the scene's (see js/shaderData/knobs.js)
    let sceneParams = settings.params ?? [];
    let allKnobs = [...withValues(engineKnobs, uiParams), ...sceneParams];
    //a knob marked pass: 'display' (exposure) belongs to the display shader,
    //so moving it does not restart the render
    let tracerKnobs  = allKnobs.filter(k => k.pass !== 'display');
    let displayKnobs = allKnobs.filter(k => k.pass === 'display');

    //the scene's switches: settings.defines = ['NAME', ...] each become a
    //#define at the very top, where all of the tracer can see them
    let defineList = settings.defines ?? [];
    let defineBlock = defineList.length
        ? `//--- scene defines ---\n` + defineList.map((d) => `#define ${d}`).join('\n') + `\n\n`
        : '';

    //the knob uniforms and the marching constants
    let knobDecls = `//--- generated uniforms (knobs) ---\n` + knobUniformDecls(tracerKnobs) + `\n`;
    let march = marchBlock(settings.march);

    //fill in the tracer's two lines
    let tracerShader = fillIn(tracerSource, 'generated', defineBlock + march + knobDecls);
    tracerShader     = fillIn(tracerShader, 'scene', '\n' + scene + '\n');


    let tracerUniforms = {

        //default resolution and framenumber
        iResolution: {
            value: new Vector3(window.innerWidth, window.innerHeight, 0.)
        },
        frameNumber: {
            value: 0
        },

        //the sky (see buildSky above). PathTracer makes the texture later
        sky: {
            value: null
        },
        skyLinear: {
            value: false   //set by PathTracer when an .hdr sky loads
        },
        skyMode: {
            value: sky.mode
        },
        skyColor1: {
            value: sky.color1
        },
        skyColor2: {
            value: sky.color2
        },


        //imported from settings: location
        facing: {
            value: new Matrix3().set(
                location.facing[0],location.facing[1],location.facing[2],
                location.facing[3],location.facing[4],location.facing[5],
                location.facing[6],location.facing[7],location.facing[8]
            ).orthonormalize()   //a saved pose can be slightly off a rotation
        },
        location: {
            value: new Vector3(
                location.position[0], location.position[1], location.position[2]
            )
        },


        //HD Rendering Default = disabled
        renderPanel: {
            value: false,
        },
        numPanels: {
            value: 1,
        },
        panelToRender: {
            value: 0,
        }

    };

    //add a uniform for every tracer knob (camera/render/scratch + scene params)
    Object.assign(tracerUniforms, knobUniforms(tracerKnobs));


    return {
        shader: tracerShader,
        uniforms: tracerUniforms,
        sky: sky,                //PathTracer makes the texture from this
        displayUniforms: knobUniforms(displayKnobs),   //for the display shader
    }
}

export default buildTraceShader;

