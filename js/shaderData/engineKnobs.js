//-------------------------------------------------
// ENGINE KNOBS
//-------------------------------------------------
// the knobs every scene has: camera, render and debug. a scene's
// settings.uiParams gives their values (prepareKnobs below).

import {knobDefaults, sceneKnobs} from "./knobs.js";

function engineKnob(k){
    return {...knobDefaults(k.name, k.type), ...k};
}

// Camera tab.
// `focalLength` is the distance to the sharp plane. the panel calls it Focus
// Distance; the saved name is kept so old settings files still load.
const cameraKnobs = [
    { name: 'aperture',    label: 'Aperture',     min: 0,  max: 0.3, step: 0.0005, value: 0,    group: 'camera' },
    { name: 'focalLength', label: 'Focus Distance', min: 0, max: 40, step: 0.01,  value: 14.92, group: 'camera' },
    { name: 'fov',         label: 'FOV',          min: 15, max: 140, step: 1,     value: 29,    group: 'camera' },
    // pass: 'display' = a uniform of the display shader, so moving it does
    // not restart the render
    { name: 'exposure',    label: 'Exposure',     min: 0,  max: 2,   step: 0.01,  value: 1,     group: 'camera', pass: 'display' },
].map(engineKnob);

// Render tab
const renderKnobs = [
    { name: 'maxBounces', label: 'Max Bounces', type: 'int', min: 1, max: 100, step: 1, value: 50, group: 'render' },
    // aim diffuse bounces at the lights (glsl/tracer/interact/aimLights.glsl):
    // the same image with less noise. off, to compare
    { name: 'aimLights',  label: 'Aim at Lights', type: 'bool', value: true, group: 'render' },
    // the sky: how bright, and turned how far about the vertical (degrees)
    { name: 'skyIntensity', label: 'Sky Intensity', min: 0, max: 4,   step: 0.01, value: 1, group: 'render' },
    { name: 'skyRotation',  label: 'Sky Rotation',  min: 0, max: 360, step: 1,    value: 0, group: 'render' },
    // spectral dispersion (glsl/tracer/rays/spectral.glsl): 0 = off (white rays)
    { name: 'dispersion', label: 'Dispersion', min: 0, max: 0.3, step: 0.005, value: 0, group: 'render' },
].map(engineKnob);

// Debug tab. uDebugMode picks a debug view (glsl/tracer/trace/debugPass.glsl):
//   0 off | 1 lit preview | 2 normals | 3 cost heatmap | 4 DE quality | 5 focus peaking
const debugKnobs = [
    { name: 'uDebugMode',   label: 'Mode',       type: 'int', min: 0,    max: 5,   step: 1,    value: 0,   group: 'debug' },
    { name: 'dbgHeatScale', label: 'Heat Scale',              min: 8,    max: 512, step: 1,    value: 128, group: 'debug' },
    { name: 'dbgFocusBand', label: 'Focus Band',              min: 0.002, max: 2, step: 0.002, value: 0.1, group: 'debug' },
].map(engineKnob);

//Each page gets fresh controls. They hold the current values shared by
//the shader builder, panel and settings writer.
export function prepareKnobs(declared, {uiParams, values}){
    const engine = knobs => knobs.map(k => ({...k, value: uiParams?.[k.name] ?? k.value}));
    return {
        camera: engine(cameraKnobs),
        render: engine(renderKnobs),
        debug:  engine(debugKnobs),
        scene:  sceneKnobs(declared, values),
    };
}
