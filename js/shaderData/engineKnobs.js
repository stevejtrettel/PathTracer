//-------------------------------------------------
// ENGINE KNOBS
//-------------------------------------------------
// the knobs every scene has: camera, render and debug. a scene's
// settings.uiParams gives their values (withValues() in knobs.js).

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
];

// Render tab
const renderKnobs = [
    { name: 'maxBounces', label: 'Max Bounces', type: 'int', min: 1, max: 100, step: 1, value: 50, group: 'render' },
    // spectral: each ray gets a random wavelength (glsl/tracer/rays/spectral.glsl).
    // `dispersion` below is how much the wavelength bends it, and does nothing
    // until spectral is on
    { name: 'spectral',   label: 'Spectral',   type: 'bool', value: false, group: 'render' },
    // aim diffuse bounces at the lights (glsl/tracer/interact/aimLights.glsl):
    // the same image with less noise. off, to compare
    { name: 'aimLights',  label: 'Aim at Lights', type: 'bool', value: true, group: 'render' },
    // the sky: how bright, and turned how far about the vertical (degrees)
    { name: 'skyIntensity', label: 'Sky Intensity', min: 0, max: 4,   step: 0.01, value: 1, group: 'render' },
    { name: 'skyRotation',  label: 'Sky Rotation',  min: 0, max: 360, step: 1,    value: 0, group: 'render' },
    { name: 'dispersion', label: 'Dispersion', min: 0, max: 0.3, step: 0.005, value: 0, group: 'render' },
];

// Debug tab. uDebugMode picks a debug view (glsl/tracer/trace/debugPass.glsl):
//   0 off | 1 lit preview | 2 normals | 3 cost heatmap | 4 DE quality | 5 focus peaking
const debugKnobs = [
    { name: 'uDebugMode',   label: 'Mode',       type: 'int', min: 0,    max: 5,   step: 1,    value: 0,   group: 'debug' },
    { name: 'dbgHeatScale', label: 'Heat Scale',              min: 8,    max: 512, step: 1,    value: 128, group: 'debug' },
    { name: 'dbgFocusBand', label: 'Focus Band',              min: 0.002, max: 2, step: 0.002, value: 0.1, group: 'debug' },
];

// all of them, in the order they are declared in the shader
const engineKnobs = [...cameraKnobs, ...renderKnobs, ...debugKnobs];

export {cameraKnobs, renderKnobs, debugKnobs, engineKnobs};
