// The knobs every scene has: camera, render and view. A scene's
// settings.uiParams gives their values (prepareKnobs below).

import {knobDefaults, sceneKnobs} from './knobs.js';

// Engine knobs are sorted by tab, so they carry no group.
function engineKnob(k){
    const {group, ...defaults} = knobDefaults(k.name, k.type);
    return {...defaults, ...k};
}

// Camera tab. focusDistance is the distance to the sharp plane.
const cameraKnobs = [
    { name: 'aperture',    label: 'Aperture',     min: 0,  max: 0.5, step: 0.0005, value: 0 },
    { name: 'focusDistance', label: 'Focus Distance', min: 0, max: 40, step: 0.01, value: 14.92 },
    { name: 'fov',         label: 'FOV',          min: 5,  max: 140, step: 0.1,     value: 29 },
    // pass: 'display' makes this a uniform of the display shader, so moving
    // it does not restart the render.
    { name: 'exposure',    label: 'Exposure',     min: 0,  max: 2,   step: 0.01,  value: 1, pass: 'display' },
].map(engineKnob);

// Render tab.
const renderKnobs = [
    { name: 'maxBounces', label: 'Max Bounces', type: 'int', min: 1, max: 100, step: 1, value: 50 },
    // Aim diffuse bounces at the lights (glsl/tracer/interact/aimLights.glsl).
    // The image is the same with less noise. Turn it off to compare.
    { name: 'aimLights',  label: 'Aim at Lights', type: 'bool', value: true },
    { name: 'cameraVisibleLights', label: 'Show Lights to Camera', type: 'bool', value: true },
    { name: 'skyIntensity', label: 'Sky Intensity', min: 0, max: 4,   step: 0.01, value: 1 },
    // Spectral dispersion (glsl/tracer/rays/spectral.glsl). At 0 the rays are white.
    { name: 'dispersion', label: 'Dispersion', min: 0, max: 0.3, step: 0.005, value: 0 },
].map(engineKnob);

// Controls specific to individual views.
const viewKnobs = [
    { name: 'heatScale', label: 'Heat Scale', min: 8,     max: 512, step: 1,     value: 128 },
    { name: 'focusBand', label: 'Focus Band', min: 0.002, max: 2,   step: 0.002, value: 0.1 },
].map(engineKnob);

// Each page gets fresh controls. They hold the current values shared by
// the shader builder, panel and settings writer.
export function prepareKnobs(declared, {uiParams, values}){
    const engine = knobs => knobs.map(k => ({...k, value: uiParams?.[k.name] ?? k.value}));
    return {
        camera: engine(cameraKnobs),
        render: engine(renderKnobs),
        view:   engine(viewKnobs),
        scene:  sceneKnobs(declared, values),
    };
}
